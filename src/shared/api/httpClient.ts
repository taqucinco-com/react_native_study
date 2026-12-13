/** API を呼ぶための通信の手段。テストでは偽物(`{ getJson }`)を渡す */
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

/** fetch で HttpClient を作る。成功以外の応答は HttpStatusError にする */
export function createFetchHttpClient(fetchFn: typeof fetch = fetch): HttpClient {
  return {
    async getJson(url, options) {
      const response = await fetchFn(url, {
        headers: { Accept: 'application/json' },
        signal: options?.signal,
      })
      if (!response.ok) throw new HttpStatusError(url, response.status)
      return response.json()
    },
  }
}
