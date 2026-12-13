import {
  createDatabaseProvider,
  createSqlitePokeBallRepository,
  expoWidgetSummaryPublisher,
} from '@/entities/pokeball/infrastructure'
import { createPokemonRepository } from '@/entities/pokemon/infrastructure'
import { createPokeBallUseCase } from '@/features/pokeball'
import { createRegisterUserUseCase } from '@/features/register-user'
import { createSyncPokeBallWidgetUseCase } from '@/features/sync-widget'
import { consoleAnalytics } from '@/shared/analytics'
import { createFetchHttpClient } from '@/shared/api'
import { kvUserIdStore } from '@/shared/auth'
import { nativeBatteryReader } from '@/shared/device'
import { expoUuidGenerator } from '@/shared/uuid'

import type { Container } from './types'

/** 実装を選んで組み立てる唯一の場所(Hilt の Module に相当) */
export function createContainer(): Container {
  const analytics = consoleAnalytics
  const pokemonRepository = createPokemonRepository(createFetchHttpClient())
  const pokeBallRepository = createSqlitePokeBallRepository(createDatabaseProvider())

  return {
    pokemonRepository,
    pokeBallReader: pokeBallRepository,
    batteryReader: nativeBatteryReader,
    pokeBall: createPokeBallUseCase(pokeBallRepository, analytics, expoWidgetSummaryPublisher),
    syncPokeBallWidget: createSyncPokeBallWidgetUseCase(
      pokeBallRepository,
      expoWidgetSummaryPublisher,
    ),
    registerUser: createRegisterUserUseCase(kvUserIdStore, expoUuidGenerator, analytics),
  }
}
