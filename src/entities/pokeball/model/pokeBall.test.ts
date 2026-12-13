import { POKE_BALL_CAPACITY, summarize } from '@/entities/pokeball/model/pokeBall'

import { pokemon } from '../../../../__tests__/support/fakes'

describe('捕獲の状況', () => {
  it('捕獲済みの一覧から、数と上限を計算する', () => {
    expect(summarize([pokemon(1), pokemon(2)])).toEqual({
      captured: 2,
      capacity: POKE_BALL_CAPACITY,
    })
  })

  it('何も捕獲していなければ、0匹になる', () => {
    expect(summarize([])).toEqual({ captured: 0, capacity: POKE_BALL_CAPACITY })
  })
})
