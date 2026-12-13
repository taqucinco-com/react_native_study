import { createDatabaseProvider } from '@/shared/local-storage/database.impl'

import { createFakeDatabase } from '../../../__tests__/support/fakeDatabase'

describe('createDatabaseProvider', () => {
  it('最初に使うまで開かない', () => {
    const open = jest.fn(async () => createFakeDatabase())

    createDatabaseProvider(open)

    expect(open).not.toHaveBeenCalled()
  })

  it('新しい DB は、開いてテーブルを作り、版を記録する', async () => {
    const db = createFakeDatabase({ userVersion: 0 })
    const open = jest.fn(async () => db)

    await expect(createDatabaseProvider(open)()).resolves.toBe(db)

    expect(open).toHaveBeenCalledWith('pokemon.db')
    expect(db.execAsync).toHaveBeenCalledTimes(1)
    expect(db.execAsync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS poke_balls'),
    )
    expect(db.execAsync).toHaveBeenCalledWith(expect.stringContaining('PRAGMA user_version = 1'))
  })

  it('版を読めないときは、新しい DB とみなしてマイグレーションする', async () => {
    const db = createFakeDatabase({ userVersion: null })

    await createDatabaseProvider(async () => db)()

    expect(db.execAsync).toHaveBeenCalledTimes(1)
  })

  it('マイグレーション済みの DB は変更しない', async () => {
    const db = createFakeDatabase({ userVersion: 1 })

    await createDatabaseProvider(async () => db)()

    expect(db.execAsync).not.toHaveBeenCalled()
  })

  it('同時に呼んでも、開くのは1回だけ', async () => {
    const open = jest.fn(async () => createFakeDatabase())
    const provider = createDatabaseProvider(open)

    const [first, second] = await Promise.all([provider(), provider()])

    expect(first).toBe(second)
    expect(open).toHaveBeenCalledTimes(1)
    expect(first.execAsync).toHaveBeenCalledTimes(1)
  })

  it('開くのに失敗したらエラーを返し、次の呼び出しでやり直す', async () => {
    const db = createFakeDatabase()
    const open = jest.fn(async () => db).mockRejectedValueOnce(new Error('開けません'))
    const provider = createDatabaseProvider(open)

    await expect(provider()).rejects.toThrow('開けません')
    await expect(provider()).resolves.toBe(db)
    expect(open).toHaveBeenCalledTimes(2)
  })

  it('マイグレーションに失敗したら、次の呼び出しでやり直す', async () => {
    const db = createFakeDatabase()
    db.execAsync.mockRejectedValueOnce(new Error('作れません'))
    const provider = createDatabaseProvider(async () => db)

    await expect(provider()).rejects.toThrow('作れません')
    await expect(provider()).resolves.toBe(db)
    expect(db.execAsync).toHaveBeenCalledTimes(2)
  })
})
