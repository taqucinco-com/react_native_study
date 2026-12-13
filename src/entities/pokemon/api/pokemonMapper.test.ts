import type { PokemonDetailDto, PokemonPageDto } from '@/shared/api'

import { toPokemonDetail, toPokemonPage } from './pokemonMapper'

describe('toPokemonPage', () => {
  it('件数と、各ポケモンの名前と URL を entity の型にする', () => {
    const dto: PokemonPageDto = {
      count: 1302,
      results: [
        { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' },
        { name: 'ivysaur', url: 'https://pokeapi.co/api/v2/pokemon/2/' },
      ],
    }

    expect(toPokemonPage(dto)).toEqual({
      count: 1302,
      results: [
        { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' },
        { name: 'ivysaur', url: 'https://pokeapi.co/api/v2/pokemon/2/' },
      ],
    })
  })

  it('API の応答に余分な項目があっても、entity には名前と URL だけを渡す', () => {
    const withExtra = {
      count: 1,
      next: 'https://pokeapi.co/api/v2/pokemon/?offset=1',
      results: [{ name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/', extra: true }],
    }
    const dto: PokemonPageDto = withExtra

    expect(toPokemonPage(dto)).toStrictEqual({
      count: 1,
      results: [{ name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' }],
    })
  })

  it('結果が空なら、空の一覧にする', () => {
    expect(toPokemonPage({ count: 0, results: [] })).toEqual({ count: 0, results: [] })
  })
})

describe('toPokemonDetail', () => {
  it('sprites.front_default を imageUrl にする', () => {
    const dto: PokemonDetailDto = {
      id: 25,
      name: 'pikachu',
      sprites: { front_default: 'https://example.com/25.png' },
    }

    expect(toPokemonDetail(dto)).toStrictEqual({
      id: 25,
      name: 'pikachu',
      imageUrl: 'https://example.com/25.png',
    })
  })

  it('画像がないポケモンは imageUrl を null にする', () => {
    const dto: PokemonDetailDto = { id: 10001, name: 'deoxys', sprites: { front_default: null } }

    expect(toPokemonDetail(dto).imageUrl).toBeNull()
  })
})
