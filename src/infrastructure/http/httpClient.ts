export interface HttpClient {
  getJson(url: string, options?: { signal?: AbortSignal }): Promise<unknown>
}

export class HttpStatusError extends Error {
  constructor(
    readonly url: string,
    readonly status: number,
  ) {
    super(`HTTP ${status}: ${url}`)
    this.name = 'HttpStatusError'
  }
}
