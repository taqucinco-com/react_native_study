# レイヤードアーキテクチャと DI

## レイヤー

```
app → presentation → usecase → domain ← infrastructure
         ↓                        ↑
      di(受け口)─────────────────┘     di/composition(app/_layout.tsx だけが使う)
```

| ディレクトリ | 置くもの | import してよいもの |
|---|---|---|
| `src/domain/` | 型、業務ルール、port(interface)、エラー | domain のみ。React、Expo、ライブラリは不可 |
| `src/usecase/` | 状態を変える操作(command) | domain のみ。React、TanStack Query、Zustand は不可 |
| `src/infrastructure/` | port の実装(HTTP、SQLite、保存、UUID、Analytics、端末の情報、ウィジェットの更新) | domain、`widgets/`、外部ライブラリ、`modules/` |
| `modules/` | ローカルの Expo モジュール(`create-expo-module --local`)。`<名前>/src/` が JS 側の窓口で、Kotlin は `<名前>/android/`、Swift は `<名前>/ios/` に置く。prebuild の autolinking でアプリに組み込まれる | `modules/`、`expo` などの UI のライブラリ |
| `src/di/` 直下 | 依存ごとの受け口(Context とフック) | domain と usecase の型 |
| `src/di/composition/` | 実装を選んで組み立てる | すべて |
| `src/presentation/` | 共通部品、query と mutation のフック、store | domain、usecase の型、di の受け口 |
| `src/app/` | 画面とレイアウト | presentation、di の受け口、domain、usecase の型、`constants`、`hooks`。ほかのルート、`infrastructure`、`di/composition` は不可(ルートの `_layout.tsx` だけ `di/composition` を使う) |
| `src/constants/`、`src/hooks/` | 層に依存しない見た目の共通部分 | `constants`、`hooks`、assets、UI のライブラリ |
| `widgets/` | 端末のウィジェットの見た目(expo-widgets)。アプリとは別の環境で描く | `widgets/`、`constants`、`hooks`、assets、domain の型、UI のライブラリ。di、presentation、infrastructure は不可。表示の更新は infrastructure から port の実装として行う |
| `stories/`、`.storybook/` | story と Storybook の設定 | 画面側と同じ範囲(`src/app/` のルートを含む)、`di/composition` の `DependenciesProvider` と型、偽物から組み立てる usecase、`__tests__/unit/support` の偽物。`di/composition/container.ts`、infrastructure、ほかの `__tests__/` は不可。`jest.fn()` を使う偽物は web で動かないので、その代わりは `stories/` に置く |

- 構成は package by layer。機能が増えて1つの変更で多くの層を行き来するようになったら、`features/<機能>/{domain,usecase,infrastructure,presentation}` に移す。

## ガードレール(lint)

依存の規則は lint のエラーにして、確定的に外れないようにする。ルールは `eslint-rules/architecture.js`、適用は `eslint.config.js`、効いていることの確認は `__tests__/lint/architecture-test.js`(`npm run test:architecture`)。

- 許可した依存だけを通す。表にないフォルダ(`src/utils/` など)はエラーになるので、足すときは `POLICIES` と上の表に定義する。
- domain と usecase は、外部ライブラリを使えない。`fetch`、`Date`、`Math.random`、`console` などの実行環境への依存も使えない。
- 通信(`fetch` など)と `INFRASTRUCTURE_PACKAGES`(`expo-sqlite`、`expo-crypto`、`zod`)は、画面側で使えない。保存や通信のライブラリを足したら、この一覧に足す。
- 画面側は、`WRITE_PORTS` の書き込みできる port を使えない。書き込みの port を足したら、この一覧に足す。
- 対象は `src/`、`modules/`、`widgets/`、`stories/`、`.storybook/`。
- `import()` と `require` の指定は、文字列で直接書く。対象のフォルダでは `eslint-disable` などのコメントは効かない。
- ルールを緩めて通さない。規則を変えるときは、この節、ルール、テストを一緒に直す。

ルールとテストを一緒に書き換えると lint もテストも通るので、ガードレール自体の変更は次の仕組みで目立たせ、人がレビューで確かめる。

- 規則を変えるときは、ルール、テスト、この節を一緒に直し、PR で人が確かめる(Claude Code が編集できないようにはしていない)。
- ガードレールのファイル(上の3つ、`.claude/`、`REVIEW.md`、`AGENTS.md`、`package.json`、`.github/`)を変えた PR には、CI の `guardrail-notice` ジョブが警告を出す(失敗にはしない)。
- 同じファイルの持ち主を `.github/CODEOWNERS` に書き、変更を通知する。一覧を変えるときは、`CODEOWNERS` と `.github/workflows/guardrail-notice.yml` を一緒に直す。
- `main` はルールセットで守る。PR を必須にし、CI の `check` と `vrt` が通らないとマージできない。force push と削除はできない。書き込みできる人が1人なので、承認は必須にしていない。

lint で確かめられるのは次の範囲まで。残りはレビューで確かめる。

| SOLID | lint で確かめること | レビューで確かめること |
|---|---|---|
| 単一責任(S) | なし | 1つのファイルや usecase が、複数の理由で変わらないか |
| 開放閉鎖(O) | なし | 実装の追加が、使う側の変更なしでできるか |
| リスコフの置換(L) | なし(型の不一致は `tsc` が検出) | 実装や偽物が、port の約束(例外、冪等性)を守るか |
| インターフェース分離(I) | 画面側が書き込みの port を使わないこと | port が、使う側に不要な操作を持たないか |
| 依存性逆転(D) | 依存の向き、実装を組み立ての外で import しないこと | port が使う側の言葉で定義されているか |

## port

- port は使う側の層に置き、使う側の言葉で名前を付ける(`PokeBallRepository.insert(pokemon)`。`SqliteClient.run(sql)` にしない)。`ports/` というフォルダは作らない。
- interface を作るのは差し替えたい境界だけ(通信、DB、保存、時刻や UUID、Analytics)。ただの計算関数には作らない。
- 読み取り側には書き込めない port を渡す(例: `PokeBallReader` は `getAll()` だけ。`PokeBallRepository` がそれを継承して書き込みを足す)。

## DI

- 実装はファクトリー関数の引数で受け取る(`createXxx(repository, analytics)`)。DI ライブラリやデコレーターは使わない。
- 組み立ては `src/di/composition/container.ts` の `createContainer()` だけで行い、`app/_layout.tsx` で一度だけ生成する。
- 画面とフックへは、依存ごとの受け口で渡す。`src/di/createDependency.ts` で作り、`DependenciesProvider.tsx` に Provider を足す。
  - Context に既定値を置かない(渡し忘れを本物で黙って動かさず、エラーにする)。
  - Container 全体を返すフック(`useContainer()` の類)は作らない。取り出せる範囲を1つの依存に限る。
  - これは Service Locator に近い形だと理解したうえで、範囲を狭く保つために採用している。
- 依存を足す手順: domain に port → infrastructure に実装 → `src/di/<name>.ts` に受け口 → `composition/` の `types.ts`、`container.ts`、`DependenciesProvider.tsx` に追加。

## query と command

- **query**(読み取り): `presentation/queries/` に `queryOptions` / `infiniteQueryOptions` を置き、依存は引数で受ける。画面は `useQuery` で購読する。読み取りを usecase に通さない。
- **command**(書き込み): 業務ルールは domain、手順は `src/usecase/<機能>/` の usecase。mutation の `mutationFn` から呼ぶ。
  - mutation の `onSettled` で関係する query を invalidate し、その Promise を return する。
  - 操作が1つの usecase は、1つの関数型(`type RegisterUser = () => Promise<...>`、`<動詞><対象>UseCase.ts`)として公開する。
  - 同じデータを書き換える操作が複数あるときは、1つの型にまとめる(`type PokeBallUseCase = { toggle, release }`、`<対象>UseCase.ts`)。
  - 業務ルールを守るために直列に実行する必要がある操作は、usecase の中で直列にする。mutation の `scope` に頼らない。
  - 1つの query で済む読み取りに usecase を挟まない。

## 状態の持ち主

判断基準は「正がアプリのメモリの外にあるか」。API を使うかどうかではない。

| 状態 | 持ち主 |
|---|---|
| 外部が正のデータの写し(API、SQLite) | TanStack Query |
| アプリが持ち主で、画面をまたぐ状態(通知、未送信の操作の意図、セッション) | Zustand |
| 1画面で閉じる状態 | `useState` |
| ほかから計算できる値(「捕獲済みか」など) | 保存せず、描画時に計算 |

- `query.data` を `useEffect` などで store にコピーしない。同期層を作らない。
- Zustand が取得データを指すときは ID だけを持ち、実体はキャッシュから読む。
- Zustand は `create` のグローバル store ではなく、`createStore` + Context で作る(テストごとに新しい store を渡せる)。
- ローカル DB を読む query と mutation には `networkMode: 'always'` を付ける(既定の `'online'` ではオフラインで止まる)。
- 楽観的更新は、通信を待つ操作にだけ使う。まず mutation の `variables` で表示だけを変える方法を検討し、複数の画面で同じ値を出すときにキャッシュを書き換える。

## ルーティング(Expo Router)

- `src/app/` には画面と `_layout.tsx`(と `+not-found.tsx` などの特殊ファイル)だけを置く。`_Item.tsx`、`_components/`、`(comps)/`、`*.test.tsx`、`.ts` の補助ファイルも、すべてルートとして登録される。
- 画面はルートファイルに直接書く(`presentation/screens/` のような中継ファイルを作らない)。ルートを開けば何が表示されるか分かる状態を保つ。
- そのルートでしか使わない部品は、ファイルが300行を超えない限り同じルートファイル内に書く。
- 複数のルートで使う部品、共用の見込みがある部品、300行を超えて切り出す部品は `src/presentation/components/` に置く。
- タブごとに `Stack` を置いてヘッダーを出す。
