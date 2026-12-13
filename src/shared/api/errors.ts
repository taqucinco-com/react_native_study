/** `cause` に元のエラーを残し、上の層には意味のある型だけを見せる */
export class FetchError extends Error {
  constructor(cause?: unknown) {
    super('データの取得に失敗しました。', { cause })
    this.name = 'FetchError'
  }
}
