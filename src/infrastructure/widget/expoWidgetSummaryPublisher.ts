import type { PokeBallSummaryPublisher } from '@/domain/pokeball/pokeBallSummaryPublisher'

/**
 * iOS 以外(Android、web)にはこのウィジェットがないので、何もしない。
 * iOS では同じ名前の `.ios.ts` が選ばれる。widgets/ の読み込みが iOS 以外で失敗しないようにしている。
 */
export const expoWidgetSummaryPublisher: PokeBallSummaryPublisher = {
  publish: async () => {},
}
