import { useSyncExternalStore } from 'react'
import { useColorScheme as useRNColorScheme } from 'react-native'

const subscribe = () => () => {}

/**
 * web はサーバーで先に描画する(app.json の web.output が server)が、サーバーは端末の配色を知らない。
 * ハイドレーションが終わるまでは light を返し、サーバーの HTML との食い違いを避ける。
 */
export function useColorScheme() {
  // サーバーとハイドレーション中は false、その後は true になる
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const scheme = useRNColorScheme()
  return hydrated ? scheme : 'light'
}
