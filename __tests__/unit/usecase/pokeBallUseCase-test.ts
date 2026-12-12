import { PokeBallFullError } from '@/domain/errors'
import { createPokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'

import { createFakeAnalytics, createInMemoryPokeBallRepository, pokemon } from '../support/fakes'

const setup = (ids: number[] = []) => {
  const repository = createInMemoryPokeBallRepository(ids.map(pokemon))
  const analytics = createFakeAnalytics()
  const pokeBall = createPokeBallUseCase(repository, analytics)
  return { repository, analytics, pokeBall }
}

describe('捕獲と解放の usecase', () => {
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
