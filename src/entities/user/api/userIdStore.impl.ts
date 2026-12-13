import Storage from 'expo-sqlite/kv-store'

import type { UserIdStore } from './userIdStore'

const KEY = 'user_id'

/** このアプリが使うキーと値の保存の操作だけ。テストでは偽物を渡す */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
}

export function createKvUserIdStore(storage: KeyValueStorage = Storage): UserIdStore {
  return {
    get: () => storage.getItem(KEY),
    set: async (userId) => {
      await storage.setItem(KEY, userId)
    },
  }
}

export const kvUserIdStore = createKvUserIdStore()
