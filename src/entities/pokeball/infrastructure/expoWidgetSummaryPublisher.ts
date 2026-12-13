import type { PokeBallSummaryPublisher } from '../model/pokeBallSummaryPublisher'

/**
 * web にはこのウィジェットがないので、何もしない。
 * iOS と Android では同じ名前の `.ios.ts` と `.android.ts` が選ばれる。widgets/ の読み込みが web で失敗しないようにしている。
 */
export const expoWidgetSummaryPublisher: PokeBallSummaryPublisher = {
  publish: async () => {},
}
