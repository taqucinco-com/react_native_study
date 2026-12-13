import { expoWidgetSummaryPublisher, type PokeBallRepository } from '@/entities/pokeball'
import { createPokemonRepository } from '@/entities/pokemon'
import { createPokeBallUseCase } from '@/features/pokeball'
import { createRegisterUserUseCase } from '@/features/register-user'
import { createSyncPokeBallWidgetUseCase } from '@/features/sync-widget'
import { consoleAnalytics } from '@/shared/analytics'
import { createFetchHttpClient } from '@/shared/api'
import { nativeBatteryReader } from '@/shared/device'
import {
  createDatabaseProvider,
  createSqlitePokeBallRepository,
  kvUserIdStore,
} from '@/shared/local-storage'
import { expoUuidGenerator } from '@/shared/uuid'

import type { Container } from './types'

/** 実装を選んで組み立てる唯一の場所(Hilt の Module に相当) */
export function createContainer(): Container {
  const analytics = consoleAnalytics
  const pokemonRepository = createPokemonRepository(createFetchHttpClient())
  // 保存先(shared)は行の型で読み書きする。entity の型として渡せることを、ここで型チェックが確かめる
  const pokeBallRepository: PokeBallRepository =
    createSqlitePokeBallRepository(createDatabaseProvider())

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
