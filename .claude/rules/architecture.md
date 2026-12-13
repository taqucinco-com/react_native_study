# FSD

## FSDとは

https://fsd.how/docs/get-started/overview/

Feature Slice Design（FSD）は、フロントエンド・アプリケーションを構築するためのアーキテクチャ手法です。簡単に言えば、コードを整理するためのルールと慣習をまとめたものです。

## なぜFSDを採用するのか

確率的に揺れるAIの出力を制御するためハーネス・ガードレールが必要であり、FSDは以下の点で出力を制御させるのに有効である。

- lintルールが作りやすく、より確定的に実装を制御することができる
- 依存方向や公開窓口（Public API）が決まっているため、AIが勝手に別機能へ深く依存するのを抑えやすい
- ドメインや境界の役割が明確なため、AIの探索範囲が絞ることができる

## 対象

src/配下のコードはFSDに従うこと。ただしテストコードは場合によってはこのルールを緩和してもよい。
（アーキテクチャに従った実装をすれば自ずとテスタビリティーは確保されるはずだが、テスト環境ならでは諸問題も考慮してのこと）

## Layer

これを本件のRNでは以下のように適用する。

| layer | description |
|---|---|
| app | アプリ全体に関わる事項、RNではappフォルダは特別な意味を持つため本件では[_app](https://fsd.how/docs/guides/tech/with-nextjs/)とする |
| ~processes~ | 現在は非推奨 |
| pages | appフォルダとしてすでにRNのエコシステムに組み込まれている |
| ~widgets~ | 本件では採用しない、公式のガイドでも非推奨 |
| features | アプリケーションドメインロジック、何をどう提供するのか、動詞が中心になることが多い |
| entities | ビジネスドメインロジック、何がこのビジネスを構築するものが、名詞が中心になることが多い |
| shared | 外界との境界やフレームワークの土台 |

### [依存ルール](https://fsd.how/docs/reference/layers/#import-rule-on-layers)

- 上位のレイヤーは下位のレイヤーに依存できるが、下位のレイヤーは上位のレイヤーに依存できない
  - e.g.
    - OK: features -> entities, shared
    - NG: entities -> features
- 同じレイヤー内でのimportを禁止
  - e.g.
    - オーダーはユーザーに紐づくものだが entities/user -> entities/post このような参照はしないこと
    - この場合IDを参照するか@x([cross-import](https://fsd.how/docs/guides/issues/cross-imports/))を使うこと
    - @x は entities だけで使える最後の手段で、渡せるのは型だけ。型以外(関数、定数、部品)が要るときは、shared に移すか、slice を統合するか、features に上げて解く
- app, shared内は例外的に依存してもよい
  - appは全てを統合しているもので、sharedにはビジネスルールがない

order.ts
```ts
export interface Order {
  id: string;
  userId: string; // User 型ではなく ID を参照する
}
```

もしくは

entities/user/model/user.ts(定義は model に置く)
```ts
export type UserId = string;
```

entities/user/@x/order.ts(ファイル名は、使う側の slice の名前にする。model の型を再公開するだけ)
```ts
export type { UserId } from '../model/user';
```

entities/order/model/order.ts
```ts
import type { UserId } from '@/entities/user/@x/order';

export interface Order {
  id: string;
  userId: UserId;
}
```

## [slice](https://fsd.how/docs/reference/slice-groups/)

ゼロカップリングと高凝集性を実現するのが目的でそれぞれのLayerの中でグルーピングする。
ただしapp, sharedにはビジネスルールがないためsliceは存在しない。

e.g.

```
entities/user/
  payment/
    invoice/
    receipt/
    transaction/
```

また構造を守るために[Public API](https://fsd.how/docs/reference/public-api/)を定義することが推奨されている。

GOOD
```ts
import { UserAvatar } from '@/entities/user';
```

BAD
```ts
import { UserAvatar } from '@/entities/user/ui/UserAvatar';
```

GOODを実現するために、以下のようなindex.tsを配置する

index.ts
```ts
export { UserAvatar } from './ui/UserAvatar';
```

```
entities/user/
  index.ts
  ui/
    UserAvatar.tsx
```

公式からの引用。
> Every slice (and segment on layers that don't have slices) must contain a public API definition.

- Sliceを変更しても外側に影響を与えない
- 内部のファイルパスを露出させない

### TIPS

1. 内部では短い名前、公開時に固有名にする。

index.ts
```ts
export { Form as AuthForm } from './ui/Form';
```

外部から参照
```ts
import { AuthForm } from '@/features/auth-form';
```

auth-formの内部ではFormと十分だが、外部に公開する際には文脈を与える。

1. 型も Public API に含める

他の slice から参照する entities/user/model/types を直接参照すると筒抜けになるのを防ぐ。

entities/user/index.ts
```ts
export type { UserId } from './model/types';
```

1. slice分割は必要に応じて行う

[スライスの分割を先取り型ではなく遅延型で行うことを推奨](https://fsd.how/docs/guides/issues/excessive-entities/#1-avoid-preemptive-slicing)。すべてのコードをmodelページのセグメント（feature）に配置し、ビジネス要件が安定した時点でリファクタリングを検討することができます。

## [segment](https://fsd.how/docs/reference/slices-segments/#segments)

最後のレベルであり、コードを技術的な性質に基づいてグループ化すること。技術的な性質ごとに自由に区切ってよい。

e.g.

```
src/
  shared/
    ui/           ← 汎用 UI キット
    api/          ← HTTP クライアント
    lib/          ← 汎用ユーティリティ
    config/       ← 環境変数・定数
  _app/
    di/           ← Dependency Injection
    styles/       ← グローバルCSS
    hooks/        ← Hooks
  entities/user/
    api/
    model/
    ui/
    index.ts
```

## 方針

### Domainの定義

ドメインは外部ライブラリに依存しないとされているがZod例外とする。

### 認証

[認証はsharedに置く](https://fsd.how/docs/guides/issues/excessive-entities/#4-store-authentication-data-in-shared)。あらゆる層から参照されることが多く、また認証の仕組みはアプリケーションのドメインに依存しないため。またユーザーと認証は密接に関連しているが、文脈を切り離すこと。

### CRUD

CRUD操作は不可欠ではありますが、多くの場合、重要なビジネスロジックを伴わない定型コードで占められる。[CRUD操作は次のように配置すること](https://fsd.how/docs/guides/issues/excessive-entities/#3-exclude-crud-operations-from-entities)。

```
shared/
  api/
    client.ts
    index.ts
  endpoints
    order.ts
    products.ts
    cart.ts
```

### UI

FSD準拠を前提に関心事の対象ごとに以下のような整理を行う。

| 関心事 | 対象 | ディレクトリ例 | 命名の例 |
|---|---|---|---|
| 構造 | ボタン、テキスト、アイコンなどの基礎的UIコンポーネント | shared/ui | Carousel, ToastContext |
| ドメイン | ビジネスロジックを含むUIコンポーネント | features/users/ui | UserNameTextBox, SearchOrderField |

- 構造Aを利用するBの場合: Aでプレフィックスをつける
  - e.g
    - Imageを利用するList -> ImageList
    - Iconを利用するButton -> IconButton
- ドメインAで利用するBの場合: （動詞がある場合は動詞を先に）Aでプレフィックスをつける
  - e.g
    - Userで利用するTextBox -> UserTextBox
    - OrderをSearchする文脈で利用するSelectBox -> SearchOrderSelectBox

```
shared/
  ui/
    button/
      IconButton.tsx
    image/
      ImageList.tsx
    toast/
      ToastContext.tsx
    carousel/
      Carousel.tsx
features/
  orders/
    ui/
      SearchOrderSelectBox.tsx
entities/
  user/
    ui/
      UserTextBox.tsx
```

### port

外部(API、DB、端末の機能)とのやり取りは、port(interface)を通す。業務ルールとテストを外部から切り離すため。

- port は使う側の slice の `model/` に置き、使う側の言葉で名前を付ける(`PokeBallRepository.insert(pokemon)`。`SqliteClient.run(sql)` にしない)。`ports/` というフォルダは作らない。
- interface を作るのは差し替えたい境界だけ(通信、DB、保存、時刻や UUID、Analytics)。ただの計算関数には作らない。
- 読み取り側には書き込めない port を渡す(例: `PokeBallReader` は `getAll()` だけ。`PokeBallRepository` がそれを継承して書き込みを足す)。
- 実装の置き場所は、層で分ける。
  - entities と features: 同じ slice の `infrastructure/` に置き、`infrastructure/index.ts` から公開する。import できるのは組み立て(`src/_app/di/`)だけ。slice の `index.ts` からは実装を公開しない。`expo-sqlite` などが画面側と Storybook(web のビルド)に入るため。
  - shared: shared は外界との境界そのものなので、実装も segment の直下に置き、segment の `index.ts` から公開する(例: `shared/api/fetchHttpClient.ts`、`shared/auth/kvUserIdStore.ts`)。`infrastructure/` は作らない。
  - どちらの実装も、画面やフックで直接作らず、組み立てで作って受け口から渡す(テストで偽物に差し替えられるようにするため)。

```
entities/pokeball/
  model/            pokeBall.ts(上限の規則)、pokeBallRepository.ts(port)
  api/              pokeBallQueries.ts(query)、pokeBallReaderContext.ts(受け口)
  infrastructure/   sqlitePokeBallRepository.ts(port の実装)、index.ts
  index.ts          model と api の公開 API
```

### DI

- 実装はファクトリー関数の引数で受け取る(`createXxx(repository, analytics)`)。DI ライブラリやデコレーターは使わない。
- 組み立ては `src/_app/di/container.ts` の `createContainer()` だけで行い、`src/_app/RootLayout.tsx` で一度だけ生成する。`src/app/_layout.tsx` は `RootLayout` を再公開するだけ。
- 画面とフックへは、依存ごとの受け口(Context とフック)で渡す。
  - 受け口は `@/shared/lib` の `createDependency` で作り、型を持つ slice の `api/` に置いて、公開 API から Provider とフックを export する(例: `entities/pokemon/api/pokemonRepositoryContext.ts`)。
  - Provider は `src/_app/di/DependenciesProvider.tsx` に並べる。
  - Context に既定値を置かない(渡し忘れを本物で黙って動かさず、エラーにする)。
  - Container 全体を返すフック(`useContainer()` の類)は作らない。取り出せる範囲を1つの依存に限る。
  - これは Service Locator に近い形だと理解したうえで、範囲を狭く保つために採用している。
- 依存を足す手順:
  1. slice の `model/` に port を定義する。
  2. 実装を置く。entities と features は `infrastructure/` に置き、`infrastructure/index.ts` から export する。shared は segment の直下に置き、segment の `index.ts` から export する。
  3. `api/` に受け口を置き、slice の `index.ts` から export する。
  4. `src/_app/di/` の `types.ts`、`container.ts`、`DependenciesProvider.tsx` に足す。
  5. 結合テストの偽の Container(`__tests__/integration/support/renderApp.tsx`)にも足す。

## CQRSと単一方向データフロー

読み取り(query)と書き込み(command)を分け、データは一方向に流す。

```
画面(app)──操作──▶ mutation(features/*/api)──▶ usecase(features/*/model)──▶ 書き込みの port
   ▲                                                                                │
   └── useQuery(entities/*/api)◀── 読み取りの port ◀── invalidate(mutation の onSettled)
```

- 画面は、キャッシュや保存先を直接書き換えない。書き込みは mutation から usecase を呼び、読み直した結果を query から受け取る。
- **query**(読み取り): entities の `api/` に `queryOptions` / `infiniteQueryOptions` を置き、依存は引数で受ける。画面は `useQuery` で購読する。読み取りを usecase に通さない。
- **command**(書き込み): 業務ルールは entities の `model/`、手順は `features/<slice>/model/` の usecase。mutation は `features/<slice>/api/` に置き、`mutationFn` から usecase を呼ぶ。
  - mutation の `onSettled` で関係する query を invalidate し、その Promise を return する。
  - 操作が1つの usecase は、1つの関数型(`type RegisterUser = () => Promise<...>`、`<動詞><対象>UseCase.ts`)として公開する。
  - 同じデータを書き換える操作が複数あるときは、1つの型にまとめる(`type PokeBallUseCase = { toggle, release }`、`<対象>UseCase.ts`)。
  - 業務ルールを守るために直列に実行する必要がある操作は、usecase の中で直列にする。mutation の `scope` に頼らない。
  - 1つの query で済む読み取りに usecase を挟まない。

## 状態管理

判断基準は「正がアプリのメモリの外にあるか」。API を使うかどうかではない。

| 状態 | 持ち主 |
|---|---|
| 外部が正のデータの写し(API、SQLite) | TanStack Query |
| アプリが持ち主で、画面をまたぐ状態(通知、未送信の操作の意図、セッション) | Zustand |
| 1画面で閉じる状態 | `useState` |
| ほかから計算できる値(「捕獲済みか」など) | 保存せず、描画時に計算 |

- `query.data` を `useEffect` などで store にコピーしない。同期層を作らない。
- Zustand が取得データを指すときは ID だけを持ち、実体はキャッシュから読む。
- Zustand は `create` のグローバル store ではなく、`createStore` + Context で作る(テストごとに新しい store を渡せる)。例: `shared/ui/snackbarStore.tsx`。
- ローカル DB を読む query と mutation には `networkMode: 'always'` を付ける(既定の `'online'` ではオフラインで止まる)。
- 楽観的更新は、通信を待つ操作にだけ使う。まず mutation の `variables` で表示だけを変える方法を検討し、複数の画面で同じ値を出すときにキャッシュを書き換える。

## ルーティング(Expo Router)

`src/app/` が FSD の pages に当たる。

- `src/app/` には画面と `_layout.tsx`(と `+not-found.tsx` などの特殊ファイル)だけを置く。`_Item.tsx`、`_components/`、`(comps)/`、`*.test.tsx`、`.ts` の補助ファイルも、すべてルートとして登録される。
- 画面はルートファイルに直接書く(`screens/` のような中継ファイルを作らない)。ルートを開けば何が表示されるか分かる状態を保つ。
- そのルートでしか使わない部品は、ファイルが300行を超えない限り同じルートファイル内に書く。
- 複数のルートで使う部品、共用の見込みがある部品、300行を超えて切り出す部品は、構造の部品なら `shared/ui/`、ドメインの部品なら features か entities の `ui/` に置く(「UI」の節)。
- タブごとに `Stack` を置いてヘッダーを出す。

## src の外のフォルダ

FSD の層には入れず、置き場所と使える範囲を決めている。

| フォルダ | 置くもの | import してよいもの | 使ってよい側 |
|---|---|---|---|
| `widgets/` | 端末のウィジェットの見た目(expo-widgets)。アプリとは別の環境で描く。FSD の widgets 層とは別物 | `widgets/`、`@/shared/config`、`@/shared/lib`、assets、entities の型、UI のライブラリ | `infrastructure/` の segment(表示の更新を port の実装として行う) |
| `modules/` | ローカルの Expo モジュール(`create-expo-module --local`)。`<名前>/src/` が JS 側の窓口で、Kotlin は `<名前>/android/`、Swift は `<名前>/ios/` に置く。prebuild の autolinking でアプリに組み込まれる | `modules/`、`expo` などの UI のライブラリ | shared と、`infrastructure/` の segment(`@/modules/<名前>/src/...` の別名で import する) |
| `stories/`、`.storybook/` | story と Storybook の設定 | `src/app/` のルート、features、entities、shared の公開 API、`src/_app/di/` の `DependenciesProvider` と型、`__tests__/unit/support` の偽物 | なし |

- story は `src/_app/di/container.ts` と slice の `infrastructure/` を使えない(`expo-sqlite` が web のビルドに失敗する)。`jest.fn()` を使う偽物は web で動かないので、その代わりは `stories/` に置く。

## 依存のルール

これらの規則は lint(`eslint-rules/architecture.js`)で強制する。仕組み、規則を変えるときの手順、外れたときの戻し方は `guardrail.md` に従う。

- **層の順序**: `_app → app(pages)→ features → entities → shared` の向きにだけ import できる。
  - `_app` と shared の中は、例外的に依存してよい。
  - ルート(`src/app/`)どうしは import しない。
  - `_app` を使ってよいルートは、`src/app/_layout.tsx` だけ。
- **同じ層の slice**: features と entities では、ほかの slice を import できない。
  - 例外は entities の `@x/<使う側の slice>.ts`(cross-import)で、その名前の slice からだけ使える(例: `@/entities/pokemon/@x/pokeball` は `entities/pokeball` だけ)。
  - `@x` を置けるのは entities だけ。FSD の公式も entities に限っている。features どうしは `@x` でもつながない。
  - `@x` のファイルに書けるのは、同じ slice の `model/` の型の再公開(`export type { X } from '../model/x'`)だけ。定義、値の再公開、`export *` は書かない。`@x` を、slice をまたぐ禁止の抜け道にしないため。
- **公開 API**: slice(shared は segment)の外からは、`@/<層>/<slice>` の `index.ts` だけを import できる。
  - slice の中は相対パスで書き、自分の `index.ts` や `@/` を通さない(循環を防ぐ)。
  - すべての slice、shared の segment、slice の `infrastructure/` に `index.ts` を置く。
- **segment**: features と entities の slice に置ける segment は、`model`、`api`、`ui`、`lib`、`config`、`infrastructure` だけ(entities はこれに `@x` を加える)。同じ slice の中の向きも決めている。
  - `model/` は、同じ slice の `api/`、`ui/`、`infrastructure/` を使えない。
  - `infrastructure/` を使えるのは、`infrastructure/` だけ。
- **port の実装**: slice の `infrastructure/` の入口は、組み立て(`src/_app/di/`)だけが import できる。shared には `infrastructure/` を作らない。
- **model の純粋さ**: features と entities の `model/` は、外部ライブラリを使えない(entities の `model/` の zod は例外。「Domainの定義」)。`fetch`、`Date`、`Math.random`、`console` などの実行環境への依存も使えない。
- **実装のライブラリ**: `expo-sqlite`、`expo-crypto`、`zod` は、shared と slice の `infrastructure/` だけで使える。例外は zod で、entities の `model/` でも使える。
  - 通信(`fetch` など)は、`model/` 以外ならどこでも使える(「model の純粋さ」)。ただし、外部とのやり取りは port の実装に閉じ込め、画面や query から直接呼ばない。
- **書き込みの port**: `PokeBallRepository` などの書き込みできる port は、features(usecase)と `_app` だけが使える。
- **置き場所**: 層、slice、segment に当てはまらない場所(`src/utils/` など)には、ファイルを置かない。
- **対象**: `src/`、`modules/`、`widgets/`、`stories/`、`.storybook/`。テスト(`__tests__/`)は対象外で、slice の内部を直接 import してよい(「対象」の節)。
