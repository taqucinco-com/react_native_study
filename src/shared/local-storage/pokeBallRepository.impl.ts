import type { DatabaseProvider } from './database.impl'

/** モンスターボールに保存する1行(捕獲したポケモン) */
export type PokeBallRow = { name: string; url: string }

/**
 * モンスターボールの保存先(SQLite の poke_balls テーブル)の読み書き。
 * shared は entities を知らないので、行の型で読み書きする。entity の型(PokeBallRepository)と
 * 形が合うことは、組み立て(src/_app/di)で渡すときに型チェックが確かめる。
 */
export type SqlitePokeBallRepository = {
  getAll(): Promise<PokeBallRow[]>
  insert(row: PokeBallRow): Promise<void>
  delete(name: string): Promise<void>
}

// 値は必ずプレースホルダー(?)で渡し、SQL に文字列連結しない
export function createSqlitePokeBallRepository(
  database: DatabaseProvider,
): SqlitePokeBallRepository {
  return {
    async getAll() {
      const db = await database()
      return db.getAllAsync<PokeBallRow>('SELECT name, url FROM poke_balls ORDER BY rowid')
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
