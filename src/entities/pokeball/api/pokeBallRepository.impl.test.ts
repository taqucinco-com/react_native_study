import { createSqlitePokeBallRepository } from '@/entities/pokeball/api/pokeBallRepository.impl'

import { createFakeDatabase } from '../../../../__tests__/support/fakeDatabase'
import { pokemon } from '../../../../__tests__/support/fakes'

const setup = (rows: unknown[] = []) => {
  const db = createFakeDatabase({ rows })
  return { db, repository: createSqlitePokeBallRepository(async () => db) }
}

describe('SqlitePokeBallRepository', () => {
  it('捕獲した順に取得する', async () => {
    const { db, repository } = setup([pokemon(2), pokemon(1)])

    await expect(repository.getAll()).resolves.toEqual([pokemon(2), pokemon(1)])
    expect(db.getAllAsync).toHaveBeenCalledWith('SELECT name, url FROM poke_balls ORDER BY rowid')
  })

  it('追加する値は、SQL に埋め込まずプレースホルダーで渡す', async () => {
    const { db, repository } = setup()
    const injection = { name: "x'); DROP TABLE poke_balls; --", url: 'https://example.com' }

    await repository.insert(injection)

    expect(db.runAsync).toHaveBeenCalledWith(
      'INSERT INTO poke_balls (name, url) VALUES (?, ?)',
      injection.name,
      injection.url,
    )
  })

  it('名前を指定して削除する', async () => {
    const { db, repository } = setup()

    await repository.delete('pokemon-1')

    expect(db.runAsync).toHaveBeenCalledWith('DELETE FROM poke_balls WHERE name = ?', 'pokemon-1')
  })

  it('DB の失敗は呼び出し元に伝える', async () => {
    const { db, repository } = setup()
    db.runAsync.mockRejectedValueOnce(new Error('書き込めません'))

    await expect(repository.insert(pokemon(1))).rejects.toThrow('書き込めません')
  })
})
