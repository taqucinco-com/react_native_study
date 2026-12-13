import { createSyncPokeBallWidgetCommand, expoWidgetSummaryPublisher } from '@/_app/screen-widget'
import { createSqlitePokeBallRepository } from '@/entities/pokeball/api/pokeBallRepository.impl'
import { createPokemonRepository } from '@/entities/pokemon/api/pokemonRepository.impl'
import { createPokeBallCommand } from '@/features/pokeball'
import { createRegisterUserCommand } from '@/features/register-user'
import { consoleAnalytics } from '@/shared/analytics/analytics.impl'
import { createFetchHttpClient } from '@/shared/api/httpClient.impl'
import { nativeBatteryReader } from '@/shared/device/batteryReader.impl'
import { createDatabaseProvider } from '@/shared/local-storage/database.impl'
import { kvUserIdStore } from '@/shared/local-storage/userIdStore.impl'
import { expoUuidGenerator } from '@/shared/uuid/uuidGenerator.impl'

import type { Container } from './types'

/**
 * 実装を選んで組み立てる唯一の場所(Hilt の Module に相当)。実装(.impl)は公開 API に出ないので、
 * ここだけが .impl のファイルを直接 import する
 */
export function createContainer(): Container {
  const analytics = consoleAnalytics
  const pokemonRepository = createPokemonRepository(createFetchHttpClient())
  const pokeBallRepository = createSqlitePokeBallRepository(createDatabaseProvider())

  return {
    pokemonRepository,
    pokeBallReader: pokeBallRepository,
    batteryReader: nativeBatteryReader,
    pokeBall: createPokeBallCommand(pokeBallRepository, analytics, expoWidgetSummaryPublisher),
    syncPokeBallWidget: createSyncPokeBallWidgetCommand(
      pokeBallRepository,
      expoWidgetSummaryPublisher,
    ),
    registerUser: createRegisterUserCommand(kvUserIdStore, expoUuidGenerator, analytics),
  }
}
