import type { SQLiteDatabase } from 'expo-sqlite'

/** このアプリが使う操作だけ。テストでは偽の DB を渡す */
export type Database = Pick<SQLiteDatabase, 'execAsync'> & {
  getFirstAsync<T>(source: string): Promise<T | null>
  getAllAsync<T>(source: string): Promise<T[]>
  runAsync(source: string, ...params: string[]): Promise<unknown>
}

/** 最初に使うときに一度だけ開いた DB を返す */
export type DatabaseProvider = () => Promise<Database>
