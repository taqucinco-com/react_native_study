import { requireOptionalNativeModule } from 'expo'

import { createWidgetSummaryPublisher, type SnapshotTarget } from './widgetSummaryPublisher'

let warned = false

/**
 * widgets/MyWidget.android は、使うときに初めて読み込む。
 * expo-widgets のネイティブモジュールがない環境(Expo Go)では、読み込みの時点で例外になり、アプリが起動しなくなるため。
 */
const lazyWidget: SnapshotTarget = {
  updateSnapshot: async (props) => {
    // import() の失敗は catch できず、画面にエラーが出る。読み込む前にネイティブモジュールの有無を調べる
    if (!requireOptionalNativeModule('ExpoWidgets')) {
      if (!warned) {
        warned = true
        console.warn('[widget] ウィジェットが使えない環境(Expo Go など)なので、更新しません')
      }
      return
    }
    const widget = (await import('../../../widgets/MyWidget.android')).default
    await widget.updateSnapshot(props)
  },
}

/** Android のホーム画面のウィジェット(widgets/MyWidget.android.tsx)を更新する */
export const expoWidgetSummaryPublisher = createWidgetSummaryPublisher(lazyWidget)
