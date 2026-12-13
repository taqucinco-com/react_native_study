import { createDatabaseProvider } from '@/infrastructure/pokeball/database'
import { createSqlitePokeBallRepository } from '@/infrastructure/pokeball/sqlitePokeBallRepository'
import { createPokemonRepository } from '@/infrastructure/pokemon/pokemonRepositoryImpl'
import { expoWidgetSummaryPublisher } from '@/infrastructure/widget/expoWidgetSummaryPublisher'
import { consoleAnalytics } from '@/shared/analytics/infrastructure'
import { createFetchHttpClient } from '@/shared/api/infrastructure'
import { kvUserIdStore } from '@/shared/auth/infrastructure'
import { nativeBatteryReader } from '@/shared/device/infrastructure'
import { expoUuidGenerator } from '@/shared/uuid/infrastructure'
import { createPokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'
import { createSyncPokeBallWidgetUseCase } from '@/usecase/pokeball/syncPokeBallWidgetUseCase'
import { createRegisterUserUseCase } from '@/usecase/user/registerUserUseCase'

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
