import MyWidget from '../../../widgets/MyWidget.android'

import { createWidgetSummaryPublisher } from './widgetSummaryPublisher'

/** Android のホーム画面のウィジェット(widgets/MyWidget.android.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(MyWidget)
