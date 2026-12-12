import { pokeBallEvent, type Analytics } from '@/domain/analytics/analytics'
import { assertCanCapture, isCaptured, summarize } from '@/domain/pokeball/pokeBall'
import type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository'
import type { PokeBallSummaryPublisher } from '@/domain/pokeball/pokeBallSummaryPublisher'
import type { PokemonResource } from '@/domain/pokemon/pokemon'

export type ToggleResult = 'captured' | 'released'

/**
 * モンスターボールへの書き込み。捕獲と解放は同じ待ち行列で1つずつ実行する
 * (「捕獲数を確認してから保存する」間に、ほかの書き込みを挟まないため)。
 */
export type PokeBallUseCase = {
  /** 捕獲していなければ捕獲し、捕獲済みなら解放する */
  toggle(pokemon: PokemonResource): Promise<ToggleResult>
  /** 解放する。すでにいない場合は何もせず false を返す(連打しても再捕獲されない) */
  release(name: string): Promise<boolean>
}

export function createPokeBallUseCase(
  repository: PokeBallRepository,
  analytics: Analytics,
  summaryPublisher: PokeBallSummaryPublisher,
): PokeBallUseCase {
  let queue: Promise<unknown> = Promise.resolve()

  // 保存した結果を読み直して知らせる。計算した値ではなく、正である保存データを元にする
  const publishSummary = async () => summaryPublisher.publish(summarize(await repository.getAll()))

  const serialize = <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task)
    // 失敗した操作があっても、後ろの操作は実行する
    queue = result.catch(() => {})
    return result
  }

  const release = async (name: string) => {
    if (!isCaptured(await repository.getAll(), name)) return false
    await repository.delete(name)
    analytics.logEvent(pokeBallEvent(name, false))
    await publishSummary()
    return true
  }

  const toggle = async (pokemon: PokemonResource): Promise<ToggleResult> => {
    const captured = await repository.getAll()
    if (isCaptured(captured, pokemon.name)) {
      // 待ち行列の中で呼ぶので、serialize を通さずに直接呼ぶ
      await release(pokemon.name)
      return 'released'
    }
    assertCanCapture(captured)
    await repository.insert({ name: pokemon.name, url: pokemon.url })
    analytics.logEvent(pokeBallEvent(pokemon.name, true))
    await publishSummary()
    return 'captured'
  }

  return {
    toggle: (pokemon) => serialize(() => toggle(pokemon)),
    release: (name) => serialize(() => release(name)),
  }
}
