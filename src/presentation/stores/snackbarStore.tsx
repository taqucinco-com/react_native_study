import { createContext, use, useState, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** 画面をまたぐ UI 状態。アプリ自身が持ち主なので Zustand に置く */
export type SnackbarState = {
  // id を持たせると、同じ文言が続いても別の通知として扱える
  snackbar: { id: number; message: string } | null
  show: (message: string) => void
  dismiss: () => void
}

export function createSnackbarStore() {
  let nextId = 0
  return createStore<SnackbarState>()((set) => ({
    snackbar: null,
    show: (message) => set({ snackbar: { id: ++nextId, message } }),
    dismiss: () => set({ snackbar: null }),
  }))
}

type SnackbarStore = ReturnType<typeof createSnackbarStore>

const SnackbarContext = createContext<SnackbarStore | null>(null)

export function SnackbarProvider({
  store,
  children,
}: {
  store?: SnackbarStore
  children: ReactNode
}) {
  const [value] = useState(() => store ?? createSnackbarStore())
  return <SnackbarContext value={value}>{children}</SnackbarContext>
}

export function useSnackbar<T>(selector: (state: SnackbarState) => T): T {
  const store = use(SnackbarContext)
  if (!store) throw new Error('SnackbarProvider がありません。')
  return useStore(store, selector)
}
