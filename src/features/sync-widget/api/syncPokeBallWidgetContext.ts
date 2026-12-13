import { createDependency } from '@/shared/lib'

import type { SyncPokeBallWidget } from '../model/syncPokeBallWidgetUseCase'

export const [SyncPokeBallWidgetProvider, useSyncPokeBallWidget] =
  createDependency<SyncPokeBallWidget>('SyncPokeBallWidget')
