This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run lint                # lint(プロジェクト全体。警告も失敗にする。npx expo lint は src/ しか見ない)
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
npm run openapi:generate    # openapi/ の仕様から型を生成する(仕様を変えたら実行する)
```

Run lint, typecheck and tests before declaring any task done.

```bash
npm run lint
npm run test:architecture
npm run format:check
npx tsc --noEmit
npx jest
npx expo start --go     # Expo Go で起動(expo-dev-client が入っているため、--go なしでは開発ビルドが対象)
```

この一部は自動でも実行する(詳しくは `.claude/rules/guardrail.md` の「自動で働くガードレール」)。jest は自動では実行しないので、終える前に自分で実行する。

```bash
npx lefthook run pre-commit   # git commit の前に走るもの: ステージしたファイルに Prettier と ESLint
npx lefthook run pre-push     # git push の前に走るもの: tsc と test:architecture(push するコミットがないときは --force)
npx lefthook install          # git のフックを入れ直す(通常は npm install のときに入る)
```

- Claude Code では、ファイルの編集後にそのファイルの ESLint(`scripts/lint-file-hook.js`)、作業を終える前に lint、型チェック、`npm run test:architecture`(`scripts/stop-check-hook.js`)が hook で走る。失敗したら直してから終える。

## ブラウザで動かして確かめる(Playwright MCP)

端末やシミュレータがない環境(VM、Devin など)では、web 版を Playwright MCP(`.mcp.json` の `playwright`)で操作して確かめる。

```bash
npx expo start --web --port 8081   # web 版を起動。ブラウザは http://localhost:8081
```

- ブラウザは headless の Chromium。入っていなければ、`npx @playwright/mcp@0.0.87 install-browser chrome-for-testing` を実行する(初回だけ。約100MB)。Google Chrome が入っている環境(GitHub Actions の Ubuntu など)では、`.mcp.json` の `--browser chromium` を `--browser chrome` にすると、インストールがいらない。root で動くコンテナでは、`args` に `--no-sandbox` が要ることがある。
- スクリーンショットの `filename` に相対パスを渡すと、リポジトリ直下に保存される。省略するか、`.playwright-mcp/` の下を指定する。
- これは Expo Go ではなく、Metro が配信する react-native-web の web 版。ネイティブの機能(ウィジェット、電池残量、`NativeTabs` の見た目、SQLite)は、web では実機と違う動きになる。web で確かめられたことを、端末でも動くことの証拠にしない。
- 既知: 開発画面に `NativeTabs` のハイドレーションの警告(`id` の食い違い)が出る。アプリの動作には影響しないので、直さず無視してよい。
- 撮った画像とスナップショットは `.playwright-mcp/` に出る(コミットしない)。

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- 手で書くネイティブのコード(Kotlin、Swift)は、`modules/<名前>/` のローカルの Expo モジュールに置く。prebuild の autolinking で組み込まれるので、`android/` と `ios/` はコミットしない。
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## このプロジェクトの設計

ポケモン図鑑のサンプルアプリ(PokeAPI の一覧・最大3匹の捕獲・設定)。FSD(Feature-Sliced Design)と DI で作っている。詳しい規則は次のファイルにあり、コードを変更する前に読むこと。

- `.claude/rules/architecture.md`: FSD の層、slice、segment、公開 API、DI、状態管理、依存のルール
- `.claude/rules/guardrail.md`: 依存のルールを守らせる lint などの仕組みと、外れたときの戻し方
- `.claude/rules/style.md`: コードの書き方
- `.claude/rules/test.md`: テスト
- `.claude/rules/known-issues.md`: 直していない既知の問題(関係するコードを触る前に読む)

最低限守ること:

- 依存の向きは `_app → app(pages)→ features → entities → shared`。同じ層のほかの slice は import せず、slice の外からは公開 API(`index.ts`)だけを使う。違反は ESLint(`eslint-rules/architecture.js`)が検出する。ルールを緩めて通さない。
- 外部(API、SQLite)が正のデータは TanStack Query、アプリ自身が持ち主の状態は Zustand。同じデータを両方に持たせない。
- 状態を変える操作は `src/features/<slice>/model/` の command(`<名前>Command.ts`)を mutation から呼ぶ。features は `api/` を持たない。読み取り(query)は entities の `api/` の `queryOptions` を `useQuery` で読む。
- 保存や通信の実装は、契約と対の名前に `.impl` を付けたファイル(`uuidGenerator.impl.ts` など)に置き、組み立て(`src/_app/di/`)だけが直接 import して受け口から渡す。置き場所は、entities では slice の `api/`、shared では segment の直下。`infrastructure/` は前のアーキテクチャの用語なので作らない。
- `src/app/` には画面と `_layout.tsx` だけを置く。`_` 付きや `(group)` のフォルダでも、ルートとして登録される。
