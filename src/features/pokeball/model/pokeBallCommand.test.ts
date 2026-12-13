import { PokeBallFullError } from '@/entities/pokeball/model/errors'
import { createPokeBallCommand } from '@/features/pokeball/model/pokeBallCommand'

import {
  createFakeAnalytics,
  createFakeSummaryPublisher,
  createInMemoryPokeBallRepository,
  pokemon,
} from '../../../../__tests__/support/fakes'

const setup = (ids: number[] = []) => {
  const repository = createInMemoryPokeBallRepository(ids.map(pokemon))
  const analytics = createFakeAnalytics()
  const summaryPublisher = createFakeSummaryPublisher()
  const pokeBall = createPokeBallCommand(repository, analytics, summaryPublisher)
  return { repository, analytics, summaryPublisher, pokeBall }
}

describe('捕獲と解放の command', () => {
  it('捕獲してイベントを送る', async () => {
    const { pokeBall, repository, analytics } = setup()

    await expect(pokeBall.toggle(pokemon(1))).resolves.toBe('captured')

    await expect(repository.getAll()).resolves.toEqual([pokemon(1)])
    expect(analytics.logEvent).toHaveBeenCalledWith({
      name: 'PokeBall',
      params: { name: 'pokemon-1', capturing: 1 },
    })
  })

  it('4匹目はエラーになり、保存もイベント送信もしない', async () => {
    const { pokeBall, repository, analytics } = setup([1, 2, 3])

    await expect(pokeBall.toggle(pokemon(4))).rejects.toThrow(PokeBallFullError)

    await expect(repository.getAll()).resolves.toHaveLength(3)
    expect(analytics.logEvent).not.toHaveBeenCalled()
  })

  it('満杯でも、捕獲済みなら解放できる', async () => {
    const { pokeBall, repository } = setup([1, 2, 3])

    await expect(pokeBall.toggle(pokemon(2))).resolves.toBe('released')

    await expect(repository.getAll()).resolves.toEqual([pokemon(1), pokemon(3)])
  })

  it('解放は2回呼んでも再捕獲せず、イベントは1回だけ', async () => {
    const { pokeBall, repository, analytics } = setup([1])

    await expect(pokeBall.release('pokemon-1')).resolves.toBe(true)
    await expect(pokeBall.release('pokemon-1')).resolves.toBe(false)

    await expect(repository.getAll()).resolves.toEqual([])
    expect(analytics.logEvent).toHaveBeenCalledTimes(1)
  })
})

describe('ウィジェットへの通知', () => {
  it('捕獲すると、捕獲後の数を知らせる', async () => {
    const { pokeBall, summaryPublisher } = setup([1])

    await pokeBall.toggle(pokemon(2))

    expect(summaryPublisher.publish).toHaveBeenCalledTimes(1)
    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 2, capacity: 3 })
  })

  it('toggle で解放しても、解放後の数を知らせる', async () => {
    const { pokeBall, summaryPublisher } = setup([1, 2])

    await pokeBall.toggle(pokemon(1))

    expect(summaryPublisher.publish).toHaveBeenCalledTimes(1)
    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 1, capacity: 3 })
  })

  it('最後の1匹を解放すると、0匹を知らせる', async () => {
    const { pokeBall, summaryPublisher } = setup([1])

    await pokeBall.release('pokemon-1')

    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 0, capacity: 3 })
  })

  it('4匹目の捕獲に失敗したときは、知らせない', async () => {
    const { pokeBall, summaryPublisher } = setup([1, 2, 3])

    await expect(pokeBall.toggle(pokemon(4))).rejects.toThrow(PokeBallFullError)

    expect(summaryPublisher.publish).not.toHaveBeenCalled()
  })

  it('すでにいないポケモンの解放では、知らせない', async () => {
    const { pokeBall, summaryPublisher } = setup([1])

    await pokeBall.release('pokemon-1')
    await pokeBall.release('pokemon-1')

    expect(summaryPublisher.publish).toHaveBeenCalledTimes(1)
  })

  it('同時に呼んだ操作は、実行した順に、その時点の数を知らせる', async () => {
    const { pokeBall, summaryPublisher } = setup([1, 2, 3])

    await Promise.all([pokeBall.release('pokemon-1'), pokeBall.toggle(pokemon(4))])

    expect(summaryPublisher.publish.mock.calls.map(([summary]) => summary.captured)).toEqual([2, 3])
  })
})

describe('同時に呼んだとき', () => {
  it('捕獲を同時に呼んでも、3匹を超えない', async () => {
    const { pokeBall, repository } = setup([1, 2])

    const results = await Promise.allSettled([
      pokeBall.toggle(pokemon(3)),
      pokeBall.toggle(pokemon(4)),
    ])

    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected'])
    await expect(repository.getAll()).resolves.toEqual([pokemon(1), pokemon(2), pokemon(3)])
  })

  it('解放と捕獲を同時に呼ぶと、呼んだ順に実行する', async () => {
    const { pokeBall, repository } = setup([1, 2, 3])

    const results = await Promise.all([pokeBall.release('pokemon-1'), pokeBall.toggle(pokemon(4))])

    expect(results).toEqual([true, 'captured'])
    await expect(repository.getAll()).resolves.toEqual([pokemon(2), pokemon(3), pokemon(4)])
  })

  it('失敗した操作のあとも、続けて実行できる', async () => {
    const { pokeBall, repository } = setup([1, 2, 3])

    const results = await Promise.allSettled([
      pokeBall.toggle(pokemon(4)),
      pokeBall.release('pokemon-1'),
    ])

    expect(results[0]).toEqual({ status: 'rejected', reason: expect.any(PokeBallFullError) })
    expect(results[1]).toEqual({ status: 'fulfilled', value: true })
    await expect(repository.getAll()).resolves.toEqual([pokemon(2), pokemon(3)])
  })
})
