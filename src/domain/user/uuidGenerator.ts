/** 実行環境に依存する値はインターフェースにして、テストで固定できるようにする */
export interface UuidGenerator {
  generate(): string
}
