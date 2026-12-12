import type { SyncPokeBallWidget } from '@/usecase/pokeball/syncPokeBallWidgetUseCase'

import { createDependency } from './createDependency'

export const [SyncPokeBallWidgetProvider, useSyncPokeBallWidget] =
  createDependency<SyncPokeBallWidget>('SyncPokeBallWidget')
