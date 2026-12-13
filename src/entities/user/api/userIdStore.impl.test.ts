import { createKvUserIdStore, type KeyValueStorage } from './userIdStore.impl'

/** メモリの中だけで保存する偽物。どのキーで読み書きしたかも記録する */
function createFakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial))
  const storage = {
    getItem: jest.fn(async (key: string) => items.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      items.set(key, value)
    }),
  } satisfies KeyValueStorage
  return { items, storage }
}

describe('ユーザー ID の保存(キーと値の保存先)', () => {
  it('まだ保存していなければ null を返す', async () => {
    const { storage } = createFakeStorage()

    await expect(createKvUserIdStore(storage).get()).resolves.toBeNull()
  })

  it('保存したユーザー ID を読み出せる', async () => {
    const { storage } = createFakeStorage()
    const store = createKvUserIdStore(storage)

    await store.set('user-1')

    await expect(store.get()).resolves.toBe('user-1')
  })

  it('user_id というキーで読み書きする(前の版で保存した ID も読める)', async () => {
    const { items, storage } = createFakeStorage({ user_id: 'saved-before' })
    const store = createKvUserIdStore(storage)

    await expect(store.get()).resolves.toBe('saved-before')
    await store.set('user-2')

    expect(storage.setItem).toHaveBeenCalledWith('user_id', 'user-2')
    expect(items.get('user_id')).toBe('user-2')
  })

  it('保存先の失敗は呼び出し元に伝える', async () => {
    const { storage } = createFakeStorage()
    storage.setItem.mockRejectedValueOnce(new Error('書き込めません'))

    await expect(createKvUserIdStore(storage).set('user-1')).rejects.toThrow('書き込めません')
  })
})
