import type { PokeBallSummaryPublisher } from '@/domain/pokeball/pokeBallSummaryPublisher'

import type { MyWidgetProps } from '../../../widgets/MyWidgetProps'

/** ウィジェットのうち、ここで使う操作だけ。テストでは偽物を渡す */
export type SnapshotTarget = {
  updateSnapshot(props: MyWidgetProps): void | Promise<void>
}

/** 捕獲の状況をウィジェットの表示に反映する。更新に失敗しても、呼び出し元には伝えない */
export function createWidgetSummaryPublisher(widget: SnapshotTarget): PokeBallSummaryPublisher {
  return {
    publish: async ({ captured, capacity }) => {
      try {
        await widget.updateSnapshot({ captured, capacity })
      } catch (error) {
        console.error('[widget] ウィジェットの更新に失敗しました', error)
      }
    },
  }
}
