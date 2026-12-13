# FSD

https://fsd.how/docs/get-started/overview/

## Layer

これを本件のRNでは以下のように適用する。

| layer | description |
|---|---|
| app | アプリ全体に関わる事項、RNではappフォルダは特別な意味を持つため本件では[_app](https://fsd.how/docs/guides/tech/with-nextjs/)とする |
| ~processes~ | 現在は非推奨 |
| pages | appフォルダとしてすでにRNのエコシステムに組み込まれている |
| ~widgets~ | 本件では採用しない、公式のガイドでも非推奨 |
| features | アプリケーションドメインロジック、何をどう提供するのか、動詞が中心 |
| entities | ビジネスドメインロジック、何がこのビジネスを構築するものが、名詞が中心 |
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

entities/user/@x/type.ts
```ts
export type UserId = string;
```

order.ts
```ts
import { UserId } from '@entities/user/@x/type';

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
export { UserAvatar } from "@/entities/user/ui/UserAvatar";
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
export { Form as AuthForm } from '@/features/auth-form/ui/Form';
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

最後のレベルであり、ードを技術的な性質に基づいてグループ化すること。技術的な性質ごとに自由に区切ってよい。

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
|---|---|---|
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

### DI

# CQRSと単一方向データフロー

# 状態管理
