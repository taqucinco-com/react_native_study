import { summarize } from '@/domain/pokeball/pokeBall'
import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'
import type { PokeBallSummaryPublisher } from '@/domain/pokeball/pokeBallSummaryPublisher'

/**
 * 保存済みの捕獲数を、ウィジェットに反映する。ウィジェットは更新されるまで初期値を表示するので、
 * 前回までに捕獲した分を、アプリの起動時に反映する。
 */
export type SyncPokeBallWidget = () => Promise<void>

export function createSyncPokeBallWidgetUseCase(
  reader: PokeBallReader,
  publisher: PokeBallSummaryPublisher,
): SyncPokeBallWidget {
  return async () => publisher.publish(summarize(await reader.getAll()))
}
