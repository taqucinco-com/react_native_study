import { createContext, use } from 'react'

/**
 * 依存1つ分の受け口を作る。受け口は使う側の型だけに依存し、
 * 実装は組み立て(src/_app/di)が Provider に渡す。
 */
export function createDependency<T extends object>(name: string) {
  // 既定値は置かない。渡し忘れは本物を使わず、エラーにする
  const Context = createContext<T | null>(null)

  function useDependency(): T {
    const value = use(Context)
    if (!value) throw new Error(`${name} が提供されていません。`)
    return value
  }

  return [Context, useDependency] as const
}
