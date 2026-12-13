import { requireOptionalNativeModule } from 'expo'

import { createLazySnapshotTarget, createWidgetSummaryPublisher } from './widgetSummaryPublisher'

/** iOS のホーム画面のウィジェット(widgets/MyWidget.ios.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(
  createLazySnapshotTarget({
    isAvailable: () => requireOptionalNativeModule('ExpoWidgets') !== null,
    load: async () => (await import('../../../../widgets/MyWidget.ios')).default,
  }),
)
