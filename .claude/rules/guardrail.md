---
paths:
  - "src/**/*.{ts,tsx}"
  - "__tests__/**/*"
  - "eslint.config.js"
  - "eslint-rules/**/*"
  - "scripts/coverage*.js"
  - "scripts/*-hook.js"
  - "scripts/install-hooks.js"
  - "lefthook.yml"
  - "package.json"
  - ".github/**/*"
  - ".gitignore"
---

# Guardrail: 方向から外れたときの戻し方

進むべき方向から外れたときに元に戻す。進む方向は `harness.md` に従う。

## 原則

lint、型チェック、`npm run test:architecture`、Prettier、jest、CI が赤になること自体がガードレール。直し方はエラーの内容に従う。ここには、赤を消すときに守ることと、赤にならない逸脱だけを書く。

- ルール(`eslint-rules/`、`eslint.config.js`)、そのテスト(`__tests__/lint/`)、基準(カバレッジの 2 ポイント、`npm audit` の `--omit=dev --audit-level=high`、gitleaks)、計測対象(`jest.collectCoverageFrom`)を緩めて通さない。緩めた変更は戻し、コードを直す。
- `npm run test:architecture` が失敗したら、テストを消さず、ルールを元に戻す。
- `--no-verify` や `LEFTHOOK=0` でフックを飛ばさない。飛ばしても CI で同じ確認が走る。
- `src/`、`modules/`、`widgets/`、`stories/`、`.storybook/` では、`eslint-disable` などのコメントでルールを外せない。
- `main` は GitHub のルールセットで、PR と `check`、`vrt` の通過を必須にし、force push と削除を禁止している。`.claude/settings.json` の `permissions.deny` は引数の書き方を変えると外れる(`git -C . push` など)ので、force push を確実に止めるのはルールセット。

## 規則を変えるとき

- 依存の規則を変えるときは、`architecture.md` の該当する節、`eslint-rules/architecture.js`、`__tests__/lint/architecture-test.js` を一緒に直し、PR で人が確かめる。Claude Code が編集できないようにはしていない。
- ルールとテストを一緒に書き換えると通ってしまうので、これらの変更は CI の `guardrail-notice` の警告を目印に、レビューで確かめる。書き込みできる人が1人なので、承認は必須にしていない。
  - 対象のファイルは、`eslint-rules/`、`eslint.config.js`、`__tests__/lint/`、`.claude/`、`REVIEW.md`、`AGENTS.md`、`package.json`、`.github/`。
  - この一覧を変えるときは、`.github/CODEOWNERS` と `.github/workflows/guardrail-notice.yml` を一緒に直す。

## 赤を見ても直し方が分からないもの

- Expo が SDK の中の新しい版を出すと、`npx expo install --check` は変更のない PR でも失敗する。チェックを外さず、`npx expo install --fix` で合わせる。
- Dependabot の PR が `npx expo install --check` で失敗したら、SDK が求める版を越えている。その PR は閉じて、`npx expo install --fix` で合わせる。
- gitleaks の誤検出は、該当の行の `gitleaks:allow` か `.gitleaksignore` で1件ずつ外す。
- ワークフローの `uses:` はタグではなく、コミットの SHA と版のコメント(`@<sha> # v7.0.1`)で書く。SHA は `gh api` でタグから解決する。

以降は、赤にならない逸脱。作業の途中と終わりに、当てはまる兆候がないかを確かめて戻す。

## アーキテクチャ

| 外れた兆候 | 戻し方 |
|---|---|
| 実装のファイルに `.impl` を付けずに置いた(組み立てにつなぐと `npm run test:architecture` が失敗するが、つながない間は止まらない) | 契約と対の名前に `.impl` を付け、`index.ts` から外し、組み立て(`src/_app/di/`)で作って受け口から渡す |
| 業務ルールや書き込みの手順を、画面や mutation に書いた | ルールは entities の `model/`、手順は features の `model/`(command)に移す |
| 同じデータの正が2か所以上になった。例: TanStack Query と Zustand や `useState`、ルートの引数に渡した実体とキャッシュ、端末の保存とメモリ | 持ち主を1つに決め、ほかは参照(ID、`queryOptions`)に置き換える |
| `useEffect` などで、状態を別の場所へコピーして同期している | 同期の処理を消し、持ち主から直接読む |
| ほかの状態から計算できる値を保存している | 保存をやめ、描画時に計算する |
| 書き込み後に、関係する query を読み直していない | mutation の `onSettled` で invalidate し、その Promise を return する |

## テストとカバレッジ

計測対象の決め方、`jest.mock` と `onlineManager` の扱いは `test.md` に従う。

| 外れた兆候 | 戻し方 |
|---|---|
| `expect` がない、または描画しただけのテストで数値が上がった | 結果を確かめる `expect` を足す。足せないテストは消す |
| 開いていない画面の行が実行されているので、確認済みと扱った | その画面を開き、表示と操作を `expect` で確かめる |
| 余白、色、レイアウトを Jest で確かめ始めた | VRT に移す |
| 数値のためだけに、tsx を分割した | 表示を切り替えるだけの短い条件は、画面に戻す |
| tsx の `??` やスタイルの分岐まで 100% を狙っている | やめて、画面の状態(`harness.md` の一覧)の確かめ漏れを探す |
| 計測対象が違う数値どうしを比べた | 同じ対象で測り直す(`npm run coverage:diff`) |
| 低下の警告が出た | 下がったファイルを確かめて、テストを足す |
