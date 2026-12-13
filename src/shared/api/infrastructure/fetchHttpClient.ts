import { HttpClient, HttpStatusError } from '../httpClient'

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
