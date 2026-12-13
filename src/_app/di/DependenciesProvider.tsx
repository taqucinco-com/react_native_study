import type { ReactNode } from 'react'

import { SyncPokeBallWidgetProvider } from '@/_app/screen-widget'
import { PokeBallReaderProvider } from '@/entities/pokeball'
import { PokemonRepositoryProvider } from '@/entities/pokemon'
import { PokeBallCommandProvider } from '@/features/pokeball'
import { RegisterUserProvider } from '@/features/register-user'
import { BatteryReaderProvider } from '@/shared/device'
import { composeProviders, provide } from '@/shared/lib'

import type { Container } from './types'

/**
 * 組み立てた実装を、依存ごとの受け口に渡す。FSD の層の順(外側から shared → entities →
 * features → _app)に並べ、層の中は slice ごとに並べる。受け口を足すときは、その層に1行を足す
 */
export function DependenciesProvider({
  container,
  children,
}: {
  container: Container
  children: ReactNode
}) {
  return composeProviders(
    [
      // shared
      provide(BatteryReaderProvider, container.batteryReader),
      // entities
      provide(PokemonRepositoryProvider, container.pokemonRepository),
      provide(PokeBallReaderProvider, container.pokeBallReader),
      // features
      provide(PokeBallCommandProvider, container.pokeBall),
      provide(RegisterUserProvider, container.registerUser),
      // _app
      provide(SyncPokeBallWidgetProvider, container.syncPokeBallWidget),
    ],
    children,
  )
}
