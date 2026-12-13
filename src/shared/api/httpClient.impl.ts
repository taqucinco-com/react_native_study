import { HttpStatusError } from './errors'
import type { HttpClient } from './httpClient'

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
