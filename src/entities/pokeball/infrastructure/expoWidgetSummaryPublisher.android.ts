import { requireOptionalNativeModule } from 'expo'

import { createLazySnapshotTarget, createWidgetSummaryPublisher } from './widgetSummaryPublisher'

/** Android のホーム画面のウィジェット(widgets/MyWidget.android.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(
  createLazySnapshotTarget({
    isAvailable: () => requireOptionalNativeModule('ExpoWidgets') !== null,
    load: async () => (await import('../../../../widgets/MyWidget.android')).default,
  }),
)
