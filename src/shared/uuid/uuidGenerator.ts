/** 実行環境に依存する値は型だけを決めて実装を引数で受け取り、テストで固定できるようにする */
export type UuidGenerator = {
  generate(): string
}
