import type { Context, ReactNode } from 'react'

/** 受け口(Context)1つ分の Provider。`provide` で作る */
export type ProviderEntry = (children: ReactNode) => ReactNode

/** 受け口と、そこに渡す値の組を作る。値の型が受け口の型と合わなければ、型チェックで失敗する */
export function provide<T>(Context: Context<T | null>, value: T): ProviderEntry {
  return function wrapWithProvider(children) {
    return <Context value={value}>{children}</Context>
  }
}

/**
 * Provider を一覧の順に入れ子にする(先頭が外側)。Provider が増えても、使う側のコードは
 * 入れ子にならず、一覧に1行を足すだけで済む。
 */
export function composeProviders(entries: ProviderEntry[], children: ReactNode): ReactNode {
  return entries.reduceRight<ReactNode>((inner, wrap) => wrap(inner), children)
}
