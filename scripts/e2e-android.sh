#!/usr/bin/env bash
# release APK を作り、接続中の Android 端末(実機またはエミュレータ)で __tests__/e2e/ の flow を流す。
# 手元と CI で同じものを実行する。端末が複数あるときは ANDROID_SERIAL で選ぶ。
#   --skip-build  ビルド済みの APK を使う
#   --build-only  APK を作るだけで終わる(端末がないときは ANDROID_ABI を指定する)
# 注意: flow は端末内のこのアプリの保存データを消す。
set -euo pipefail
cd "$(dirname "$0")/.."

skip_build=false
build_only=false
case "${1:-}" in
  --skip-build) skip_build=true; shift ;;
  --build-only) build_only=true; shift ;;
esac

ADB="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb"
APK=android/app/build/outputs/apk/release/app-release.apk
ARTIFACT_DIR=e2e-artifacts
DEVICE_VIDEO=/data/local/tmp/e2e-recording.mp4

# 接続中の端末を1台に決める
select_device() {
  if [[ -n "${ANDROID_SERIAL:-}" ]]; then
    echo "$ANDROID_SERIAL"
    return
  fi
  local devices
  devices=$("$ADB" devices | awk 'NR > 1 && $2 == "device" { print $1 }')
  if [[ $(grep -c . <<<"$devices") -ne 1 ]]; then
    echo "端末を1台だけ接続するか、ANDROID_SERIAL で指定してください:" >&2
    "$ADB" devices -l >&2
    return 1
  fi
  echo "$devices"
}

# release は JS を同梱するので、Metro を起動しなくてよい。ABI は指定がなければ接続先の端末の分だけ作る
build_apk() {
  # android/ は prebuild の生成物(コミットしない)。ないときだけ作る
  [[ -d android ]] || npx expo prebuild --platform android
  local abi="${ANDROID_ABI:-}"
  if [[ -z "$abi" ]]; then
    local serial
    serial=$(select_device)
    abi=$("$ADB" -s "$serial" shell getprop ro.product.cpu.abi | tr -d '\r')
  fi
  (cd android && NODE_ENV=production ./gradlew :app:assembleRelease "-PreactNativeArchitectures=$abi")
}

if [[ "$build_only" == true ]]; then
  build_apk
  exit
fi

serial=$(select_device)
if [[ "$skip_build" == false ]]; then
  ANDROID_SERIAL="$serial" build_apk
fi

"$ADB" -s "$serial" install -r "$APK"

rm -rf "$ARTIFACT_DIR"
mkdir -p "$ARTIFACT_DIR"

# screenrecord は最長3分で止まる
"$ADB" -s "$serial" shell screenrecord "$DEVICE_VIDEO" >/dev/null 2>&1 &
recorder=$!

stop_recording() {
  "$ADB" -s "$serial" shell pkill -INT screenrecord || true
  wait "$recorder" || true
  "$ADB" -s "$serial" pull "$DEVICE_VIDEO" "$ARTIFACT_DIR/recording.mp4" || true
  "$ADB" -s "$serial" shell rm -f "$DEVICE_VIDEO" || true
}
trap stop_recording EXIT

maestro --udid "$serial" test __tests__/e2e \
  --debug-output "$ARTIFACT_DIR/debug" \
  --flatten-debug-output \
  --format JUNIT \
  --output "$ARTIFACT_DIR/report.xml" \
  "$@"
