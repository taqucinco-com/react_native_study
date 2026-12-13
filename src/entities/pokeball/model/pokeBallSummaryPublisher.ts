import type { PokeBallSummary } from './pokeBall'

/**
 * 捕獲の状況を、端末のホーム画面のウィジェットに知らせる port。
 * ウィジェットを更新できなくても、捕獲と解放は成功として扱う。実装は失敗を記録し、
 * 呼び出し元には reject を返さない。
 */
export interface PokeBallSummaryPublisher {
  publish(summary: PokeBallSummary): Promise<void>
}
