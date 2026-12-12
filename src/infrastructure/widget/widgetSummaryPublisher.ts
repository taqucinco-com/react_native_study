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

type LazySnapshotTargetOptions = {
  /** ウィジェットのネイティブモジュールがあるか。Expo Go にはない */
  isAvailable: () => boolean
  /** ウィジェットを読み込む。ネイティブモジュールがないと、読み込みの時点で例外になる */
  load: () => Promise<SnapshotTarget>
}

/**
 * ウィジェットを、使うときに初めて読み込む。
 * 起動時に読み込むと、ネイティブモジュールがない環境(Expo Go)ではアプリが開けなくなる。
 * import() の失敗は try/catch で止められないので、読み込む前に isAvailable で確かめる。
 * 使えないときは、警告を一度だけ出して何もしない。
 */
export function createLazySnapshotTarget({
  isAvailable,
  load,
}: LazySnapshotTargetOptions): SnapshotTarget {
  let warned = false
  return {
    updateSnapshot: async (props) => {
      if (!isAvailable()) {
        if (!warned) {
          warned = true
          console.warn('[widget] ウィジェットが使えない環境(Expo Go など)なので、更新しません')
        }
        return
      }
      const widget = await load()
      await widget.updateSnapshot(props)
    },
  }
}
