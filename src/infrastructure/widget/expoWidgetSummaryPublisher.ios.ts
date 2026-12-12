import MyWidget from '../../../widgets/MyWidget'

import { createWidgetSummaryPublisher } from './widgetSummaryPublisher'

/** iOS のホーム画面のウィジェット(widgets/MyWidget.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(MyWidget)
