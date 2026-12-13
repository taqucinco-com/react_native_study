---
paths:
  - "src/**/*.{ts,tsx}"
  - "__tests__/**/*.{ts,tsx}"
  - "stories/**/*.{ts,tsx}"
  - ".storybook/**/*.{ts,tsx}"
  - "scripts/**/*.js"
---

# コードの書き方

## 書式

- 書式は Prettier(`.prettierrc.json`)に任せ、手で揃えない。`npm run format` で整形し、`npm run format:check` で確かめる(CI でも実行する)。`npm run lint` も書式の違反をエラーにする。
- 文の終わりに `;` を付けない。行頭が `(` や `[` になる文には、Prettier が先頭に `;` を付けるので、そのまま残す。
- 文字列は単一引用符(JSX の属性は二重引用符)、インデントは空白2つ、行幅は100文字まで、複数行の末尾にはカンマを付ける。
- JSX の開きタグの `>` は、最後の属性と同じ行に置く。
- `prettier-ignore` や `eslint-disable` で書式の指摘を消さない。

## 全般

- TypeScript の `strict` を前提にする。`any` と型アサーション(`as`)で型エラーを黙らせない。
- オブジェクトの型は `type` で書き、`interface` は使わない。型を広げるときは交差型(`A & { … }`)にする。生成した型(`generated/`)は対象外。lint で強制する。例外が必要なときは README の「interface を使いたいとき」。
- 契約(外部とのやり取りの型)と実装は、ファイルを分ける。実装のファイルは、契約と対の名前に `.impl` を付ける(`uuidGenerator.ts` と `uuidGenerator.impl.ts`)。プラットフォーム別の実装は `.impl` の後ろに付ける(`batteryReader.impl.web.ts`)。実装は `index.ts` から export せず、組み立て(`src/_app/di/container.ts`)だけが直接 import する(lint で強制する)。
- コメントと UI の文言は日本語。コメントには「なぜそうするか」を書き、コードを読めば分かることは書かない。
- import の並びは「外部パッケージ」「`@/` のパス(パス順)」「相対パス」の3グループに分け、間を空行で区切る。層をまたぐ import は `@/` を使う。`src/` の外は `@/assets/`、`@/modules/` の別名を使い、`../../../modules/...` のような相対パスにしない。別名を足すときは、`tsconfig.json` の `paths`、`package.json` の `jest.moduleNameMapper`、`.storybook/main.ts` の alias、`eslint-rules/architecture.js` の `resolveLocal` をそろえる。
- ファクトリー関数は `createXxx`、command は `createXxxCommand` と `type Xxx`(操作をまとめた型は `type XxxCommand`)。ファイル名は `<名前>Command.ts`、外部とやり取りする実装は技術名を前に付ける(`createSqlitePokeBallRepository`、`kvUserIdStore`)。
- slice の中は相対パスで import する。slice(shared は segment)の外からは `@/<層>/<slice>` の公開 API を使い、内部のファイルを直接指定しない。公開 API には、外から使うものと、その引数や戻り値の型だけを export する。

## React

- React 19 の書き方を使う: `use(Context)`、`<Context value={...}>`。
- アプリで1つだけ作るもの(Container、QueryClient、store)は `useState(() => create...())` で一度だけ生成する。
- フックはトップレベルで呼ぶ。条件分岐やコールバックの中で呼ばない。
- Zustand は selector で必要な値だけを読む。複数の値をまとめて返すときは `useShallow`。
- 色と余白は `@/shared/config` の `Colors` と `Spacing`、文字は `ThemedText` / `ThemedView` を使う。

## TanStack Query

- query key と `queryFn` は `queryOptions` に1か所だけ定義し、画面と `queryClient` の操作で同じものを使う。
- `useQueries` の `combine` はコンポーネントの外に定義する(参照を固定する)。
- ローディング、エラー、オフライン(`fetchStatus === 'paused'`)、空の状態を画面ごとに扱う。

## データの変換とエラー

- API の取得(CRUD)は `src/shared/api/endpoints/` に置き、応答を zod で検証して API の形(DTO)のまま返す。entity の型への変換(mapper)は、その slice の `api/` で行う。DTO を entities の `model/` や画面に出さない。
- API の仕様は、使うエンドポイントと項目だけを `openapi/` に書く。型は `npm run openapi:generate` で `src/shared/api/generated/` に生成してコミットする。生成物は手で直さない。
- 生成した型は実行時に検証しないので、zod のスキーマも書き、両者の型が一致することを型チェックで確かめる(`endpoints/pokemon.ts` の `DtoMatchesSpec`)。
- 通信の失敗は意味のあるエラー(`FetchError` など)に包み、元のエラーは `cause` に残す。
- SQL の値は必ずプレースホルダー(`?`)で渡す。文字列連結しない。
