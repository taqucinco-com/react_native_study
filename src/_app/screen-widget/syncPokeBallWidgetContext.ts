import { createDependency } from '@/shared/lib'

import type { SyncPokeBallWidget } from './syncPokeBallWidgetCommand'

export const [SyncPokeBallWidgetProvider, useSyncPokeBallWidget] =
  createDependency<SyncPokeBallWidget>('SyncPokeBallWidget')
