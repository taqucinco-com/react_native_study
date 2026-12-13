import { QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'

import { DependenciesProvider } from '@/_app/di/DependenciesProvider'
import { createContainer } from '@/_app/di/container'
import { createQueryClient } from '@/_app/providers/createQueryClient'
import { useQueryLifecycle } from '@/_app/providers/useQueryLifecycle'
import { AnimatedSplashOverlay } from '@/_app/ui/animated-icon'
import { useRegisterUser } from '@/features/register-user'
import { useSyncPokeBallWidget } from '@/features/sync-widget'
import { useBatteryLevel } from '@/shared/device'
import { useColorScheme } from '@/shared/lib'
import { Snackbar, SnackbarProvider } from '@/shared/ui'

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
