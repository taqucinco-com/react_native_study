import { focusManager, onlineManager } from '@tanstack/react-query'
import * as Network from 'expo-network'
import { useEffect } from 'react'
import { AppState } from 'react-native'

/** ブラウザーにある「フォーカス」と「オンライン」を、React Native の仕組みで TanStack Query に伝える */
export function useQueryLifecycle() {
  useEffect(() => {
    const appState = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active')
    })

    onlineManager.setEventListener((setOnline) => {
      const update = (state: Network.NetworkState) => setOnline(state.isConnected !== false)
      const subscription = Network.addNetworkStateListener(update)
      Network.getNetworkStateAsync().then(update).catch(console.warn)
      return () => subscription.remove()
    })

    return () => appState.remove()
  }, [])
}
