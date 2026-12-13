import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'
import type { DatabaseProvider } from '@/shared/local-storage'

import type { PokeBallRepository } from './pokeBallRepository'

// 値は必ずプレースホルダー(?)で渡し、SQL に文字列連結しない
export function createSqlitePokeBallRepository(database: DatabaseProvider): PokeBallRepository {
  return {
    async getAll() {
      const db = await database()
      return db.getAllAsync<PokemonResource>('SELECT name, url FROM poke_balls ORDER BY rowid')
    },
    async insert({ name, url }) {
      const db = await database()
      await db.runAsync('INSERT INTO poke_balls (name, url) VALUES (?, ?)', name, url)
    },
    async delete(name) {
      const db = await database()
      await db.runAsync('DELETE FROM poke_balls WHERE name = ?', name)
    },
  }
}
