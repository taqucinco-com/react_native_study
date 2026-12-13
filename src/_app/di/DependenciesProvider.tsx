import type { ReactNode } from 'react'

import { PokeBallReaderProvider } from '@/entities/pokeball'
import { PokemonRepositoryProvider } from '@/entities/pokemon'
import { PokeBallUseCaseProvider } from '@/features/pokeball'
import { RegisterUserProvider } from '@/features/register-user'
import { SyncPokeBallWidgetProvider } from '@/features/sync-widget'
import { BatteryReaderProvider } from '@/shared/device'

import type { Container } from './types'

/** 組み立てた実装を、依存ごとの受け口に渡す */
export function DependenciesProvider({
  container,
  children,
}: {
  container: Container
  children: ReactNode
}) {
  return (
    <PokemonRepositoryProvider value={container.pokemonRepository}>
      <PokeBallReaderProvider value={container.pokeBallReader}>
        <PokeBallUseCaseProvider value={container.pokeBall}>
          <SyncPokeBallWidgetProvider value={container.syncPokeBallWidget}>
            <RegisterUserProvider value={container.registerUser}>
              <BatteryReaderProvider value={container.batteryReader}>
                {children}
              </BatteryReaderProvider>
            </RegisterUserProvider>
          </SyncPokeBallWidgetProvider>
        </PokeBallUseCaseProvider>
      </PokeBallReaderProvider>
    </PokemonRepositoryProvider>
  )
}
