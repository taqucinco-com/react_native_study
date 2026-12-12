import { QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'

import { DependenciesProvider } from '@/di/composition/DependenciesProvider'
import { createContainer } from '@/di/composition/container'
import { useRegisterUser } from '@/di/registerUser'
import { useSyncPokeBallWidget } from '@/di/syncPokeBallWidget'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { Snackbar } from '@/presentation/components/Snackbar'
import { AnimatedSplashOverlay } from '@/presentation/components/animated-icon'
import { useBatteryLevel } from '@/presentation/queries/batteryQueries'
import { createQueryClient } from '@/presentation/queries/createQueryClient'
import { useQueryLifecycle } from '@/presentation/queries/useQueryLifecycle'
import { SnackbarProvider } from '@/presentation/stores/snackbarStore'

// 描画を待たずに進める。失敗は握りつぶさず、未処理の rejection として報告させる
void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  // アプリで一度だけ生成する
  const [container] = useState(createContainer)
  const [queryClient] = useState(createQueryClient)
  const colorScheme = useColorScheme()
  useQueryLifecycle()

  return (
    <DependenciesProvider container={container}>
      <QueryClientProvider client={queryClient}>
        <SnackbarProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <RegisterUserOnLaunch />
            <SyncWidgetOnLaunch />
            <LogBatteryLevelOnLaunch />
            <AnimatedSplashOverlay />
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
            <Snackbar />
          </ThemeProvider>
        </SnackbarProvider>
      </QueryClientProvider>
    </DependenciesProvider>
  )
}

function RegisterUserOnLaunch() {
  const registerUser = useRegisterUser()
  useEffect(() => {
    registerUser().catch(console.error)
  }, [registerUser])
  return null
}

function SyncWidgetOnLaunch() {
  const syncPokeBallWidget = useSyncPokeBallWidget()
  useEffect(() => {
    syncPokeBallWidget().catch(console.error)
  }, [syncPokeBallWidget])
  return null
}

function LogBatteryLevelOnLaunch() {
  const { data, error } = useBatteryLevel()
  useEffect(() => {
    if (data !== undefined) console.log('[battery] level', data)
    if (error) console.error(error)
  }, [data, error])
  return null
}
