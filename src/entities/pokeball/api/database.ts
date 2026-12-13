import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite'

const SCHEMA_VERSION = 1

/** このアプリが使う操作だけ。テストでは偽の DB を渡す */
export type Database = Pick<SQLiteDatabase, 'execAsync'> & {
  getFirstAsync<T>(source: string): Promise<T | null>
  getAllAsync<T>(source: string): Promise<T[]>
  runAsync(source: string, ...params: string[]): Promise<unknown>
}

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

export type DatabaseProvider = () => Promise<Database>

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
