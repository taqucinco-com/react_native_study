import MyWidget from '../../../widgets/MyWidget.ios'

import { createWidgetSummaryPublisher } from './widgetSummaryPublisher'

/** iOS のホーム画面のウィジェット(widgets/MyWidget.ios.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(MyWidget)
