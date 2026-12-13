import { openDatabaseAsync } from 'expo-sqlite'

import type { Database, DatabaseProvider } from './database'

const SCHEMA_VERSION = 1

async function migrate(db: Database) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version')
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS poke_balls (
      name TEXT PRIMARY KEY NOT NULL,
      url TEXT NOT NULL
    );
    PRAGMA user_version = ${SCHEMA_VERSION};
  `)
}

/** 最初に使うときに一度だけ開いてマイグレーションする */
export function createDatabaseProvider(
  openDatabase: (name: string) => Promise<Database> = openDatabaseAsync,
  name = 'pokemon.db',
): DatabaseProvider {
  let database: Promise<Database> | null = null

  const open = async () => {
    const db = await openDatabase(name)
    await migrate(db)
    return db
  }

  return () => {
    database ??= open().catch((error) => {
      database = null // 次の呼び出しでやり直せるようにする
      throw error
    })
    return database
  }
}
