/** API を呼ぶための通信の手段。テストでは偽物(`{ getJson }`)を渡す */
export type HttpClient = {
  getJson(url: string, options?: { signal?: AbortSignal }): Promise<unknown>
}
