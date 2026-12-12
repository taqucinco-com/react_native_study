import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'

import { DependenciesProvider } from '@/di/composition/DependenciesProvider'
import type { Container } from '@/di/composition/types'
import { SnackbarProvider } from '@/presentation/stores/snackbarStore'
import { createPokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'
import { createSyncPokeBallWidgetUseCase } from '@/usecase/pokeball/syncPokeBallWidgetUseCase'

import {
  createFakeAnalytics,
  createFakeSummaryPublisher,
  createInMemoryPokeBallRepository,
  fakePokemonRepository,
} from '../../unit/support/fakes'

/** 外部(PokeAPI、SQLite、Analytics、ウィジェット)だけを偽物にして、usecase は本物を組み立てる */
function createFakeContainer(): Container {
  const repository = createInMemoryPokeBallRepository()
  const summaryPublisher = createFakeSummaryPublisher()
  return {
    pokemonRepository: fakePokemonRepository,
    pokeBallReader: repository,
    batteryReader: { getLevel: async () => null },
    pokeBall: createPokeBallUseCase(repository, createFakeAnalytics(), summaryPublisher),
    syncPokeBallWidget: createSyncPokeBallWidgetUseCase(repository, summaryPublisher),
    registerUser: async () => ({ status: 'alreadyRegistered', userId: 'test-user' }),
  }
}

/** `src/app/` のルートをそのまま描画し、依存を組み立てるルートの `_layout` だけを差し替える */
export function renderApp(initialUrl: string) {
  const container = createFakeContainer()
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  })

  function TestRootLayout() {
    return (
      <DependenciesProvider container={container}>
        <QueryClientProvider client={queryClient}>
          <SnackbarProvider>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </SnackbarProvider>
        </QueryClientProvider>
      </DependenciesProvider>
    )
  }

  return renderRouter(
    { appDir: './src/app', overrides: { _layout: TestRootLayout } },
    { initialUrl },
  )
}
