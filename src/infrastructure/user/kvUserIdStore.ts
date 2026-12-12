import Storage from 'expo-sqlite/kv-store'

import type { UserIdStore } from '@/domain/user/userIdStore'

const KEY = 'user_id'

export const kvUserIdStore: UserIdStore = {
  get: () => Storage.getItem(KEY),
  set: async (userId) => {
    await Storage.setItem(KEY, userId)
  },
}
