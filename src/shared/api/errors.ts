/** 成功以外の HTTP の応答。`createFetchHttpClient` が投げる */
export class HttpStatusError extends Error {
  constructor(
    readonly url: string,
    readonly status: number,
  ) {
    super(`HTTP ${status}: ${url}`)
    this.name = 'HttpStatusError'
  }
}

/** `cause` に元のエラーを残し、上の層には意味のある型だけを見せる */
export class FetchError extends Error {
  constructor(cause?: unknown) {
    super('データの取得に失敗しました。', { cause })
    this.name = 'FetchError'
  }
}
