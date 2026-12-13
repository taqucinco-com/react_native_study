import { createDependency } from '@/shared/lib'
import type { SyncPokeBallWidget } from '@/usecase/pokeball/syncPokeBallWidgetUseCase'

export const [SyncPokeBallWidgetProvider, useSyncPokeBallWidget] =
  createDependency<SyncPokeBallWidget>('SyncPokeBallWidget')
