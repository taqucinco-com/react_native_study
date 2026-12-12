# Review instructions

プロジェクトの規則は `AGENTS.md` と `.claude/rules/` にある。レビューではそれに反する変更を指摘する。

## 重大(必ず指摘する)

- 依存の向きの違反。`eslint.config.js` や `eslint-rules/` のルールを緩める、許可の一覧を広げる、`__tests__/lint/` の確認を消す変更も含む。
- 同じデータを TanStack Query と Zustand(または `useState`)の両方に持たせる変更。`query.data` を store へコピーする `useEffect`。
- command を usecase を通さずに書く変更(画面や mutation から Repository の書き込みを直接呼ぶ)。
- 書き込み後に関係する query を invalidate していない mutation。
- `src/app/` に画面と `_layout.tsx` 以外のファイルを置く変更。
- SQL の文字列連結、認証情報や `credentials.json` のコミット。
- API の応答を検証せずに domain や画面へ渡す変更。

## 注意(根拠を添えて指摘する)

- 1つの依存を足すのに Container 全体を返すフックを作る、Context に既定値を置くなど、DI の範囲を広げる変更。
- オフライン(`fetchStatus === 'paused'`)、エラー、空の状態の扱い漏れ。
- 業務ルールや usecase を変えたのにテストがない。成功する経路しかテストしていない。
- テストできる処理を `jest.collectCoverageFrom` の計測対象から外す変更。
- 差し替える予定のない処理に interface を作るなど、必要以上の抽象化。

## 指摘しない

- import の並びや書式など、lint と型チェックで検出できること。
- 好みの問題(変数名の言い回し、早期 return の有無など)。
- `scripts/reset-project.js` と `android/`(生成物)。

Nit は1回のレビューで5件までにする。
