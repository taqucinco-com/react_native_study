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

## 自動で働くガードレール

**このプロジェクトは、設計(レイヤーの依存の向き)を lint で守らせるガードレールを置いている。** 違反は lint のエラーになり、CI の `check` ジョブが失敗する。`main` へは、`check` と `vrt` が通った PR でしかマージできない。

| 守るもの | 仕組み | 確かめるコマンド | 外れたとき |
|---|---|---|---|
| 依存の向き、層ごとに使えるライブラリと実行環境の機能、書き込みできる型(`src/`、`modules/`、`widgets/`、`stories/`、`.storybook/`) | `eslint-rules/architecture.js` と `eslint.config.js` | `npm run lint` | エラー |
| Promise の扱い漏れ(`onSettled` で invalidate の Promise を返し忘れるなど)、`any`、`@ts-ignore` などのコメント(`src/`) | typescript-eslint の型の情報を使う検査(`eslint.config.js`) | `npm run lint` | エラー |
| フックの依存配列の漏れ、ほかの lint の警告 | `react-hooks/exhaustive-deps` をエラーにし、lint を `--max-warnings 0` で実行する(`package.json` の `lint`) | `npm run lint` | エラー |
| オブジェクトの型を `type` で書くこと(`src/`。生成物と `INTERFACE_ALLOWED` を除く) | `@typescript-eslint/consistent-type-definitions`(`eslint.config.js`) | `npm run lint` | エラー |
| 上のルールが緩められていないこと | `__tests__/lint/architecture-test.js` | `npm run test:architecture` | エラー |
| 配列や索引のアクセスでの `undefined`、`switch` の抜け、返し忘れ、`override` の付け忘れ | `tsconfig.json`(`strict`、`noUncheckedIndexedAccess`、`noFallthroughCasesInSwitch`、`noImplicitReturns`、`noImplicitOverride`) | `npx tsc --noEmit` | エラー |
| 書式 | Prettier | `npm run format:check` | エラー |
| カバレッジの低下 | `scripts/coverage.js`(Claude Code の hook と CI) | `npm run coverage:diff` | 警告のみ |
| Claude Code が force push しないこと | `.claude/settings.json` の `permissions.deny` | なし | 操作が拒否される |
| ガードレールのファイルの変更を見落とさないこと | CI の `guardrail-notice` ジョブ(`.github/workflows/guardrail-notice.yml`)と `.github/CODEOWNERS` | なし | 警告のみ |
| `main` を PR と CI を通さずに変えないこと | GitHub のルールセット(PR を必須、`check` と `vrt` を必須、force push と削除を禁止) | なし | マージできない |
| Expo の SDK と互換の版 | CI の `check` ジョブ | `npx expo install --check`(ネットワークが必要) | エラー。`npx expo install --fix` で直す |
| 本番の依存の既知の脆弱性(high 以上) | CI の `check` ジョブ | `npm audit --omit=dev --audit-level=high` | エラー |
| シークレットのコミット | CI の `secrets` ジョブ(gitleaks)と `.gitignore` | `gitleaks git --log-opts="origin/main..HEAD" .` | エラー |
| 依存とアクションの更新 | `.github/dependabot.yml`(週1回の PR。SDK を越える更新は除外) | なし | PR が作られる |
| ワークフローのアクションの改ざん | アクションをコミットの SHA で固定(Dependabot が更新する) | `actionlint` | なし(レビューで確かめる) |

上の確認は CI でも実行するが、次の仕組みでもっと早く気づけるようにしている。

| いつ | 仕組み | 実行するもの | 外れたとき |
|---|---|---|---|
| `git commit` の前 | lefthook(`lefthook.yml` の `pre-commit`) | ステージしたファイルだけに Prettier と ESLint(1〜2秒) | コミットが止まる |
| `git push` の前 | lefthook(`lefthook.yml` の `pre-push`) | `npx tsc --noEmit` と `npm run test:architecture`(3〜5秒) | push が止まる |
| Claude Code がファイルを編集した後 | PostToolUse の hook(`scripts/lint-file-hook.js`) | 編集したファイルだけに ESLint(1秒ほど) | エラーを Claude に返す |
| Claude Code が作業を終える前 | Stop の hook(`scripts/stop-check-hook.js`) | 変更があるときだけ `npm run lint`、`npx tsc --noEmit`、`npm run test:architecture` | 終わらせずに Claude に直させる。直した後も失敗したら、止めずに利用者へ知らせる |

- git のフックは、`npm install` のときに `prepare`(`scripts/install-hooks.js`)が入れる。CI と git の管理下にない場所では入れない。
- jest(10〜25秒)は重いので、どちらのフックにも入れていない。終える前に `npx jest` を実行し、CI でも確かめる。
- `--no-verify` や `LEFTHOOK=0` でフックを飛ばして通さない。飛ばしても CI で同じ確認が走る。
- Stop の hook は、前回すべて通った変更と同じなら測り直さない(記録は `node_modules/.cache/stop-check-hook`)。

- `src/`、`modules/`、`widgets/`、`stories/`、`.storybook/` では、`eslint-disable` などのコメントでルールを外せない。
- `npx expo lint` は引数がないと `src/` しか見ない。lint は `npm run lint` で実行する。
- ルールとテストを一緒に書き換えると通ってしまうので、これらの変更は `guardrail-notice` の警告を目印に、レビューで確かめる。書き込みできる人が1人なので、承認は必須にしていない。
  - 対象のファイルは、`eslint-rules/`、`eslint.config.js`、`__tests__/lint/`、`.claude/`、`REVIEW.md`、`AGENTS.md`、`package.json`、`.github/`。
  - この一覧を変えるときは、`.github/CODEOWNERS` と `.github/workflows/guardrail-notice.yml` を一緒に直す。
- `permissions.deny` の Bash の規則は、引数の書き方を変えると外れる(`git -C . push` など)。force push を確実に止めるのはルールセット。
- Expo が SDK の中の新しい版を出すと、`npx expo install --check` は変更のない PR でも失敗する。チェックを外さず、`npx expo install --fix` で合わせる。
- Dependabot の PR が `npx expo install --check` で失敗したら、SDK が求める版を越えている。その PR は閉じて、`npx expo install --fix` で合わせる。
- `npm audit` の基準(`--omit=dev`、`--audit-level=high`)と gitleaks の検出は、緩めて通さない。誤検出は、該当の行の `gitleaks:allow` か `.gitleaksignore` で1件ずつ外す。
- `uses:` はタグではなく、コミットの SHA と版のコメント(`@<sha> # v7.0.1`)で書く。SHA は `gh api` でタグから解決する。

## 設計の依存ルール(lint)

`architecture.md` に書いた依存の規則(「lint での強制」の節に一覧がある)を、lint のエラーにして確定的に守らせる。規則の中身は `architecture.md` に書き、ここには仕組みだけを書く。

| 役割 | ファイル |
|---|---|
| ルール | `eslint-rules/architecture.js`(`local/architecture`) |
| 適用 | `eslint.config.js`(`model/` での実行環境のグローバルと `Math.random` の禁止もここ) |
| 効いていることの確認 | `__tests__/lint/architecture-test.js`(`npm run test:architecture`) |

- 許可した依存だけを通す。層、slice、segment に当てはまらないファイルは「どの層にも属さない」エラーになる。
- ルールの中の一覧は、足すものがあれば一緒に足す。
  - `SEGMENTS`: slice に置ける segment と、同じ slice の中の向き。
  - `CROSS_IMPORT_LAYERS`: `@x` を置ける層。
  - `EXTERNAL_IO_PACKAGES`: 保存や通信のライブラリ。
  - `WRITE_ACCESS`: 書き込みできる型(画面は command 経由でしか書き込まない)。
  - `INTERFACE_ALLOWED`(`eslint.config.js`): `interface` を使ってよいファイルと理由。足す手順は README の「interface を使いたいとき」。
- 実装は `.impl` のファイル名で見分ける(一覧は持たない)。実装を組み立てにつないで `.impl` を付け忘れると、`npm run test:architecture` の「組み立てが…すべて実装(.impl)のファイルから」が失敗する。
- `import()` と `require` の指定は、文字列で直接書く(変数にすると依存を検査できないので、エラーになる)。
- 規則を変えるときは、`architecture.md` の該当する節、ルール、テストを一緒に直し、PR で人が確かめる。Claude Code が編集できないようにはしていない。

## lint で守れる範囲

lint で確かめられるのは次の範囲まで。残りはレビューで確かめる。

| SOLID | lint で確かめること | レビューで確かめること |
|---|---|---|
| 単一責任(S) | なし | 1つのファイル、slice、command が、複数の理由で変わらないか |
| 開放閉鎖(O) | なし | 実装の追加が、使う側の変更なしでできるか |
| リスコフの置換(L) | なし(型の不一致は `tsc` が検出) | 実装や偽物が、型の約束(例外、冪等性)を守るか |
| インターフェース分離(I) | 画面側が書き込みできる型を使わないこと | 公開 API が、使う側に不要なものを持たないか |
| 依存性逆転(D) | 依存の向き、model が外部ライブラリと実行環境に依存しないこと、実装(`.impl`)を組み立ての外で import しないこと | 実装のファイルに `.impl` を付け忘れていないか |

以降は、作業の途中と終わりに、当てはまる兆候がないかを確かめて戻す。

## アーキテクチャ

| 外れた兆候 | 戻し方 |
|---|---|
| `local/architecture` のエラーが出た | 依存の向きを直す。下の層に移す、公開 API(`index.ts`)に足す、ID で参照する、`@x` を使う、のどれかで直す。外部とのやり取りは、実装を entities の `api/`(shared は segment の直下)に置き、`src/_app/di/` で渡す |
| 「どの層にも属さない」エラーが出た | 既存の層、slice、segment に置く。新しい segment が必要なら、先に `architecture.md`、`SEGMENTS`、テストを足す |
| 公開 API(`index.ts`)のない slice や segment を作った(`npm run test:architecture` が失敗する) | `index.ts` を置き、外から使うものだけを export する |
| ルール、許可の一覧、`eslint.config.js` を緩めて通した | 緩めた変更を戻して、コードの依存を直す |
| `npm run test:architecture` が失敗した | テストを消さず、ルールを元に戻す |
| 実装のファイルに `.impl` を付けずに置いた(組み立てにつながない間は lint では止まらない) | 契約と対の名前に `.impl` を付け、`index.ts` から外し、組み立て(`src/_app/di/`)で作って受け口から渡す |
| 業務ルールや書き込みの手順を、画面や mutation に書いた(lint では止まらない) | ルールは entities の `model/`、手順は features の `model/`(command)に移す |
| 同じデータの正が2か所以上になった。例: TanStack Query と Zustand や `useState`、ルートの引数に渡した実体とキャッシュ、端末の保存とメモリ(lint では止まらない) | 持ち主を1つに決め、ほかは参照(ID、`queryOptions`)に置き換える |
| `useEffect` などで、状態を別の場所へコピーして同期している(lint では止まらない) | 同期の処理を消し、持ち主から直接読む |
| ほかの状態から計算できる値を保存している(lint では止まらない) | 保存をやめ、描画時に計算する |
| 書き込み後に、関係する query を読み直していない(lint では止まらない) | mutation の `onSettled` で invalidate し、その Promise を return する |

## テストとカバレッジ

| 外れた兆候 | 戻し方 |
|---|---|
| 数値を上げるために、`jest.collectCoverageFrom` から外した | 対象に戻す。外すのは、実装を組み立てるファイル、端末の機能に直接依存する画面側のファイル、web 専用のファイル(`*.web.ts(x)`)だけ |
| 手で書いたコードを `generated/` に置いた | 本来の場所に移す。`generated/` には、コマンドで生成し直せるファイルだけを置く |
| `jest.collectCoverageFrom` で、層やフォルダを丸ごと外した | フォルダ単位の除外を消す。外す必要があるファイルは、1つずつ指定する |
| 計測対象から外すファイルに、テストできる処理が混ざった | 処理を別のファイルに分けて、対象に残す |
| `expect` がない、または描画しただけのテストで数値が上がった | 結果を確かめる `expect` を足す。足せないテストは消す |
| 開いていない画面の行が実行されているので、確認済みと扱った | その画面を開き、表示と操作を `expect` で確かめる |
| 余白、色、レイアウトを Jest で確かめ始めた | VRT に移す |
| 数値のためだけに、tsx を分割した | 表示を切り替えるだけの短い条件は、画面に戻す |
| tsx の `??` やスタイルの分岐まで 100% を狙っている | やめて、画面の状態(`harness.md` の一覧)の確かめ漏れを探す |
| `jest.mock` でモジュールを差し替えた | DI で偽物を渡す |
| `onlineManager` を変えたまま、次のテストに進んでいる | `afterEach` で戻す |
| 計測対象が違う数値どうしを比べた | 同じ対象で測り直す(`npm run coverage:diff`) |
| 低下の警告が出た | 下がったファイルを確かめて、テストを足す。基準(2ポイント)を緩めたり、対象から外したりして消さない |
