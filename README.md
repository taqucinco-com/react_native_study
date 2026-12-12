# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   make setup
   npm install
   ```

2. Start the app

   ```bash
   # あらかじめAndroid Emulatorを起動しておいてください
   npx expo run:android # expo-dev-client 前提で起動します、初回だけはとても時間がかかります
   # 実機やエミュレーターが複数つながっているときは、-d (--device) でインストール先を選べます
   # npx expo run:android -d          # 一覧から対話で選ぶ
   # npx expo run:android -d "Pixel 8" # デバイス名を指定する
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## 参考

- https://docs.expo.dev/ja/tutorial/introduction/
- https://www.youtube.com/watch?v=Yh6Qlg2CYwQ
- https://code.visualstudio.com/docs/debugtest/debugging
- https://rakuraku-engineer.com/posts/react-native-introduction/
- zustand（状態管理）
- https://www.youtube.com/watch?v=zHZjJDTTHJg
- https://www.youtube.com/watch?v=2wXYLWz3YEQ
- https://saleksovski.github.io/react-native-android-widget/docs
- https://docs.expo.dev/versions/latest/sdk/ui/jetpack-compose/
- https://developer.android.com/develop/ui/compose/designsystems/material3?hl=ja
- https://reactnative.dev/docs/turbo-native-modules-introduction?language=typescript&platforms=android

# Android

```sh
npx expo prebuild --platform android
npx expo run:android
npx expo start
# a を入力する
```

# iOS

前提: Xcode と rbenv が入っていること。

```sh
make setup # 初回だけ。.ruby-version の Ruby と CocoaPods を rbenv で入れる
npx expo prebuild --platform ios
npx expo run:ios # pod install もこの中で実行される
npx expo start
# i を入力する
```

## iOS ビルドが `cannot find 'exsqlite3_*' in scope` で失敗するとき

`node_modules` を入れ直した後に失敗することがある。

原因は2つ重なっている。

直し方:

```sh
cd ios && pod install && cd ..
rm -rf ~/Library/Developer/Xcode/DerivedData/rn-*
rm -rf ~/Library/Developer/Xcode/DerivedData/ModuleCache.noindex
npm run ios
```

- `pod install` で出る `Unable to determine whether to build ... as a module` の警告(`Pods-rn` と `Pods-ExpoWidgetsTarget` の組み合わせ)は、エラーではない。無視してよい。
- 予防: `node_modules` を作り直したら、`npm run ios` の前に `pod install` を実行する。

# Storybook
.storybook/main.ts で対象を決定。
```
npm run storybook
```

Chrome の DevTools で、prefers-color-scheme を上書きします。react-native-web は、この設定の変更を監視しているので、再読み込みなしで反映されます。

1. DevTools を開きます(Cmd+Option+I)。
2. Cmd+Shift+P でコマンドメニューを開きます。
3. Show Rendering と入力して、Rendering パネルを開きます。
4. Emulate CSS media feature prefers-color-scheme を light か dark にします。

# VRT
```
npm run vrt:update # npx playwright test --update-snapshot を Docker上で行い、成果物をマウントして持ってくる
npm run vrt # npx playwright test を Docker上で比較する
npx playwright show-report
```
Playwrightで画面を撮り、比較をしています。

# TIPS
```
npx expo-router-sitemap
```

## Expo Go でブレークポイントを置いてデバッグする(React Native DevTools)

Hermes のアプリは、追加の設定なしで、ブラウザの DevTools からブレークポイントを置いてステップ実行できる。公式: https://docs.expo.dev/debugging/tools/

1. `npx expo start --go` で起動し、エミュレータか実機の Expo Go でアプリを開く。
2. Expo を起動したターミナルで `j` を押す。React Native DevTools が開く。
3. Sources タブで、`Cmd+P` でファイル名を検索して開き(例: `(home)/index.tsx`)、行番号をクリックしてブレークポイントを置く。コードに `debugger` と書いても止まる。
4. アプリを操作して、そのコードを通すと止まる。止まっている間は次のことができる。
   - 右側の Scope で、変数の値を見る。
   - 上部のボタンで、再開、ステップオーバー、ステップイン、ステップアウトする。
   - Console タブで、止まった位置のスコープのコードを実行する。
5. 例外で止めたいときは、Sources タブの右パネルで Pause on exceptions を有効にする。握りつぶされる例外(Expo Router の `ErrorBoundary` など)は、Pause on caught exceptions も有効にする。

そのほかのタブ: Console(ログ)、Network(`fetch` の通信)、Components(React のコンポーネントの props)、Profiler。

うまくいかないとき:

- `No compatible apps connected` と出る: `j` を押した時点で、Expo Go が Metro につながっていない。アプリの画面(一覧など)を開いたまま、もう一度 `j` を押す。つながらなければ、`adb reverse tcp:8081 tcp:8081` をして、Expo Go でアプリを開き直す。
- ブレークポイントが止まらない: ターミナルで `r` を押して再読み込みし、置き直す。描画済みの画面は、操作するか再読み込みしないと、そのコードを通らない。React Compiler が有効なので、行がずれて止まらないことがある。その場合は、近くに `debugger` と書く(コミットしない)。
- ネイティブ側(Kotlin / Swift、ウィジェット、電池残量)は追えない: DevTools は JavaScript だけ。開発ビルドにして、Android Studio や Xcode で見る。
- `npx expo start --web` で開く `localhost:8081` は Expo Go ではない。その場合は、ブラウザ自体の開発者ツール(Chrome DevTools)を使う。
