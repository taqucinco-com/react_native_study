import {
  assertCanCapture,
  isCaptured,
  POKE_BALL_CAPACITY,
  summarize,
} from '@/entities/pokeball/model/pokeBall'

import { pokemon } from '../../../../__tests__/support/fakes'
import { PokeBallFullError } from './errors'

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

describe('捕獲済みかどうか', () => {
  it('同じ名前のポケモンがいれば捕獲済み', () => {
    expect(isCaptured([pokemon(1), pokemon(2)], 'pokemon-2')).toBe(true)
  })

  it('同じ名前のポケモンがいなければ、捕獲していない', () => {
    expect(isCaptured([pokemon(1)], 'pokemon-2')).toBe(false)
    expect(isCaptured([], 'pokemon-1')).toBe(false)
  })

  it('名前だけで判断し、URL は見ない', () => {
    const sameName = { name: 'pokemon-1', url: 'https://example.com/other/' }

    expect(isCaptured([sameName], 'pokemon-1')).toBe(true)
  })
})

describe('捕獲できるか(上限)', () => {
  it('上限は3匹', () => {
    expect(POKE_BALL_CAPACITY).toBe(3)
  })

  it('上限より1匹少なければ、捕獲できる', () => {
    expect(() => assertCanCapture([pokemon(1), pokemon(2)])).not.toThrow()
  })

  it('何も捕獲していなければ、捕獲できる', () => {
    expect(() => assertCanCapture([])).not.toThrow()
  })

  it('上限に達していれば、上限を持つ PokeBallFullError にする', () => {
    const full = [pokemon(1), pokemon(2), pokemon(3)]

    expect(() => assertCanCapture(full)).toThrow(PokeBallFullError)
    expect(() => assertCanCapture(full)).toThrow('モンスターボールへの捕獲は3匹までです。')
    try {
      assertCanCapture(full)
    } catch (error) {
      expect(error).toMatchObject({ name: 'PokeBallFullError', capacity: 3 })
    }
  })

  it('上限を超えていても(データの不整合)、捕獲できない', () => {
    expect(() => assertCanCapture([pokemon(1), pokemon(2), pokemon(3), pokemon(4)])).toThrow(
      PokeBallFullError,
    )
  })
})
