import type { ReactNode } from 'react'

import { BatteryReaderProvider } from '@/di/batteryReader'
import { PokeBallReaderProvider } from '@/di/pokeBallReader'
import { PokeBallUseCaseProvider } from '@/di/pokeBallUseCase'
import { PokemonRepositoryProvider } from '@/di/pokemonRepository'
import { RegisterUserProvider } from '@/di/registerUser'
import { SyncPokeBallWidgetProvider } from '@/di/syncPokeBallWidget'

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
