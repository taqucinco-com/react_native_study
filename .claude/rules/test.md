---
paths:
  - "__tests__/**/*"
  - "src/entities/**/*"
  - "src/features/**/*"
  - "src/shared/**/*"
  - "src/app/**/*"
  - "stories/**/*"
  - ".storybook/**/*"
  - "playwright.config.ts"
  - "scripts/vrt.sh"
  - ".github/workflows/**/*"
  - "scripts/e2e-android.sh"
  - "scripts/coverage*.js"
---

# テスト

## 配置と実行

- 単体テストは、対象のコードの隣に `<対象>.test.ts(x)` として置く(コロケーション。例: `src/entities/pokeball/model/pokeBall.ts` と `pokeBall.test.ts`)。実装のテストは `<名前>.impl.test.ts`。
- **`src/app/` の下にはテストを置かない。** Expo Router は `src/app/` の下のファイルをすべてルートとして登録するので、`ball.test.tsx` も `/ball.test` というルートになる(Expo の公式ドキュメントも、テストを app の外に置くよう求めている)。画面のテストは結合テストとして `__tests__/integration/` に置く。
- ほかのテストは種類ごとに `__tests__/{integration,vrt,e2e,lint}/` に分ける。`lint/` はアーキテクチャのルールの確認で、`npm run test:architecture` で実行する(Jest の対象外)。結合テストのファイル名は `<対象>-test.ts(x)`。
- 偽物と fixture は `__tests__/support/` に置き、単体テスト、結合テスト、story から使う。結合テストだけの補助は `__tests__/integration/support/` に置く。
- 実行は `npx jest`(単体と結合の両方)。片方だけは `npx jest src`、`npx jest __tests__/integration`。jest-expo を使い、`@/` は `package.json` の `moduleNameMapper` で解決する。

## 層ごとの方針

| 対象 | 方法 |
|---|---|
| entities の `model/`(業務ルール)と features の command | 偽物(`createInMemoryPokeBallRepository` など)を引数で渡す。React は使わない |
| 保存や通信の実装(entities の `api/` と shared) | 偽の `HttpClient`、`fetch`、DB(`support/fakeDatabase.ts`)を渡す。応答の変換、検証の失敗、エラーの包み方、SQL の値の渡し方、開き直しを確かめる |
| query と mutation のフック | `renderHook` に、使う依存の Provider だけを包んだ wrapper を渡す |
| 画面の操作と遷移 | 結合テスト(下の節) |
| 画面の見た目(レイアウトの差分) | VRT(下の節) |
| SQL が実機で正しく動くこと(SQLite への保存)、ネイティブの UI(タブ、戻る)を通る操作 | E2E(下の節) |
| 端末固有の見た目 | 端末で確認する |

- `jest.mock` でモジュールを差し替えず、DI で偽物を渡す。`jest.fn()` は呼び出しの確認に使う。
- 時刻や UUID のように実行ごとに変わる値は、偽物を渡して固定する。

## フックのテスト

- テストごとに新しい `QueryClient` と store を作る。`defaultOptions` は `queries: { retry: false, gcTime: Infinity }`、`mutations: { gcTime: Infinity }`。
- `@testing-library/react-native` 14 の `renderHook` は Promise を返すので `await` する。
- `onlineManager` を変えたら `afterEach` で戻す。

## 何を書くか

- 業務ルール(上限、重複、冪等性)は境界値を含めて書く。
- 並行実行で壊れる処理(上限チェック、登録)は、同時に呼ぶテストを書く。
- 失敗時に「何が残り、何が通知されるか」を書く。成功する経路だけで終わらせない。
- 新しい command と query の振る舞いを追加したら、テストも追加する。
- 単体テストは slice の内部のファイルを直接 import してよい。テストのファイル(`*.test.ts(x)`)は、層のルールと純粋さのルールの対象外(`eslint.config.js`)。偽物と fixture(`__tests__/support/`)と結合テストの補助は、画面側と同じく公開 API から import する(story からも使うため)。

## カバレッジ

```bash
npm run test:coverage                        # 計測。HTML は coverage/lcov-report/index.html
npm run coverage:diff                        # origin/main との分岐点と比べる
npm run coverage:diff -- --base origin/<ブランチ>
```

- 計測対象は `package.json` の `jest.collectCoverageFrom`。外すのは、実装を組み立てるファイル、端末の機能に直接依存する画面側のファイル、web 専用のファイル(`*.web.ts(x)`)だけ。数値を上げるために外さない。web 専用のファイルは、ローカルの開発用で本番のアプリでは使わないので外す(判断は人が行った)。
- 保存や通信の実装(entities の `api/` と shared)は対象に含める。フォルダ単位(`**`)では外さない(テストできる処理や、あとから足すファイルまで外れる)。端末の機能を呼ぶだけの薄いファイル(`uuidGenerator.impl.ts` など)は、未実行のまま数える。端末の機能を引数で受け取れる形(`createKvUserIdStore(storage)` など)にすれば、偽物を渡してテストできる。
- 型定義(`.d.ts`)、`__tests__/`、`__mocks__/`、テストの名前のファイルは、`src/` に置かれても外す。生成ファイルは `src/**/generated/` に置く。この場所は、カバレッジと書式(Prettier)の対象外で、アーキテクチャのルールは適用する。コマンドで生成し直せるファイルだけを置き、手で書いたコードは置かない。
- 外すファイルは E2E か端末で確かめる。テストできる処理は、そのファイルに混ぜない。
- 比較は `scripts/coverage.js` が行う。合計の行、分岐、関数のどれかが 2 ポイント以上下がると警告する(失敗にはしない)。Istanbul の「文」は、行とほぼ同じ指標なので数えない。base も作業ツリーの計測対象の設定で測る。
- 次の2か所で動く。

| 場所 | 動き |
|---|---|
| Claude Code の hook(`.claude/settings.json`、`scripts/coverage-hook.js`) | `gh pr create` の前に作業ツリーを計測し、低下か計測の失敗があれば警告する。PR の作成は止めない |
| CI(`.github/workflows/ci.yml` の `coverage` ジョブ) | PR に結果をコメントする(2回目からは書き換える) |

## 結合テスト

`expo-router/testing-library` で `src/app/` のルートを Jest 上に描画して操作する。E2E は時間がかかるので、端末がなくても確かめられる操作はここに書く。

- `__tests__/integration/support/renderApp.tsx` の `renderApp(<URL>)` で描画する。依存を組み立てるルートの `_layout` だけを差し替えるので、そのファイルの変更はテストされない。
- API、SQLite、Analytics など外部に依存するものは、すべて偽物にする。command は本物を組み立てる。依存を足したら `renderApp.tsx` の偽の Container にも足す。
- タブはネイティブの UI なので、タップせず、目的のタブの URL から始める。タブの操作は E2E で確かめる。
- すべてのタブが描画されるので、開かないタブの依存も必要になる。
- 操作は `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })` で行う(`renderRouter` は偽のタイマーを使う)。
- 遷移は `expect(screen).toHavePathname(...)` と、表示された内容の両方で確かめる。
- Jest で読めないものは `package.json` の `jest` で置き換える。CSS は `support/styleStub.js`、Reanimated は公式の resolver。

## Visual Regression Test(VRT)

Storybook(react-native-web)で画面を描画し、Playwright で撮影して golden と比べる。確かめるのは web で描いたレイアウトの差分で、Android の実際の見た目(ヘッダー、タブ、フォント、文字の折り返し)は保証しない。

### コマンド(Docker を起動しておく)

```bash
npm run vrt                          # 比較
npm run vrt:update                   # golden の作成と更新
npm run vrt:update -- -g settings    # テスト名で絞って更新
npm run storybook                    # ブラウザで story を確認(Docker は不要)
```

- 撮影は手元も CI も `scripts/vrt.sh` が使う Playwright の Docker イメージ(linux/arm64)で行う。`npx playwright test` を直接実行しない。
  - 手元(Apple Silicon)も CI(`ubuntu-24.04-arm`)もネイティブで動く。amd64 にすると Mac では QEMU で動き、Chrome が落ちる(Rosetta 2 がないとき)。
- CI(`.github/workflows/ci.yml` の `vrt` ジョブ)は golden を作らず、ない場合は失敗する。

### 配置

ルートの階層(`npx expo-router-sitemap` の URL)に合わせる。`(tabs)` などのグループ名は含めない。`/` は `stories/` と `__tests__/vrt/` の直下。

| ファイル | 内容 |
|---|---|
| `stories/<ルート>/stories.tsx` | story。`title` はルート名(例: `settings`) |
| `__tests__/vrt/<ルート>/golden-{light,dark}.png` | 基準画像。コミットする |
| `__tests__/vrt/<ルート>/__{light,dark}.png` | 比較のたびに撮る画像。コミットしない |

`Default` 以外の story は、`golden-<story名>-dark.png` のようにファイル名に story 名が入る。

### golden の更新

- 意図した見た目の変更のときだけ更新する。失敗を消すために更新しない。
- 画像を目で見て、正しいことを確認してからコミットする(自動比較が保証するのは「前と同じ」ことだけ)。差分は `npx playwright show-report` で確認する。
- `@playwright/test` の版を上げると Docker イメージも変わる。`npm run vrt` で確認し、必要なら撮り直す。
- 合格の基準は、違うピクセルが 0.1% 以下(`playwright.config.ts` の `maxDiffPixelRatio`)。緩めて通さない(1% では余白の変更を見逃した)。

### story を書くとき

- 画面と、画面が間接的に import するものは、web で描画できる必要がある。
  - データや端末の機能は、`DependenciesProvider` などで偽物を渡す。`src/_app/di/container.ts` を import しない(`expo-sqlite` が web のビルドに失敗する)。
  - 実行環境が要る API は `.storybook/main.ts` の alias で差し替える。`expo-router` の代替は `.storybook/mocks/expo-router.tsx` で、使う API が増えたら足す。
- データは固定する。ネットワークの画像やフォント、現在時刻、乱数に依存させない。

## E2E

Maestro で、端末に入れた release APK を操作する。Android をローカルと CI(下の節)で実行する。

### コマンド(Maestro CLI と、実機かエミュレータを用意する)

```bash
npm run e2e:android                        # ビルド、インストール、全 flow の実行
npm run e2e:android -- --skip-build        # ビルド済みの APK を使う
ANDROID_SERIAL=emulator-5554 npm run e2e:android   # 端末が複数あるとき
```

`maestro` を直接実行する場合(ビルドとインストールはしないので、先に APK を端末に入れる):

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk

maestro test __tests__/e2e                              # 全 flow
maestro test __tests__/e2e/settings_terms.yaml          # 1つの flow
maestro --udid emulator-5554 test __tests__/e2e         # 端末が複数あるとき
maestro check-syntax __tests__/e2e/settings_terms.yaml  # 構文の確認(端末は不要)
```

- 直接実行すると、`e2e-artifacts/` への結果の出力と録画はしない。

どちらの方法でも共通:

- flow は端末内のこのアプリの保存データを消す(`clearState`)。
- 一覧は PokeAPI から取得するので、端末にネットワークが必要。
- 結果(JUnit、ログ、失敗時のスクリーンショット、録画)は `e2e-artifacts/` に出る。端末の画面や通知が写るので、コミットしない。録画は最長3分。
- `android/` は `expo prebuild` の生成物で、コミットしない。スクリプトはないときだけ作る。手元の `android/` は作り直されないので、`app.json`、ネイティブの依存、`modules/` を変えたら、先に `npx expo prebuild --platform android --clean` を実行する。手で書くネイティブのコードは `modules/` に置き、`android/` は編集しない。

### flow を書くとき

- `__tests__/e2e/` の直下に置いた YAML が実行対象になる。共通の手順は `__tests__/e2e/subflows/` に置く。
- 各 flow は `subflows/launch.yaml` で、保存データがない状態から始める。
- タブは `subflows/open-tab.yaml` で開く。`tapOn: "ホーム"` は、OS のナビゲーションバーのボタンに一致することがある。
- 文言か `accessibilityLabel` で要素を指定する。座標では指定しない。

### CI(GitHub Actions)

- `android_emulator_e2e_test.yml` は、PR が `main` にマージされたとき(`main` への push)に動く。手動でも実行できる(`workflow_dispatch`)。`main` はルールセットで PR を必須にしているので、`main` への push はマージにあたる。マージを止めるチェックではないので、失敗したら後から直す。
- `android_emulator_dry_run.yml` は手動実行だけ。
- 手動実行は、ワークフローのファイルが `main` にないと起動できない。

| ファイル | 内容 |
|---|---|
| `.github/workflows/android_emulator_dry_run.yml` | エミュレータの作成と起動だけを確かめる。画面の画像と録画を残す |
| `.github/workflows/android_emulator_e2e_test.yml` | APK を作るジョブと、エミュレータで flow を流すジョブ |

- ビルドと実行は手元と同じ `scripts/e2e-android.sh` を使う(`--build-only` と `--skip-build`)。
- Maestro の版は、ワークフローの `MAESTRO_VERSION` で固定する。手元の版を上げたら合わせる。
