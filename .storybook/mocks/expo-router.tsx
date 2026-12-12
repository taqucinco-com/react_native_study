import type { ReactNode } from 'react'

/** 見た目の確認に要る分だけ用意する。画面が使う API が増えたら、ここに足す。 */
export function Link({ children }: { href: string; asChild?: boolean; children: ReactNode }) {
  return children
}
