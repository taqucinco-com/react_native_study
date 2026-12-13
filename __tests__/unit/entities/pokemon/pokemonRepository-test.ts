import { createPokemonRepository } from '@/entities/pokemon/infrastructure/pokemonRepository'
import { FetchError } from '@/shared/api/errors'
import { HttpStatusError } from '@/shared/api/httpClient'
import { createFetchHttpClient } from '@/shared/api/infrastructure/fetchHttpClient'

describe('PokemonRepository', () => {
  it('limit と offset を付けて一覧を取得する', async () => {
    const getJson = jest.fn(async () => ({ count: 0, results: [] }))

    await createPokemonRepository({ getJson }).getList(50, 100)

    expect(getJson).toHaveBeenCalledWith('https://pokeapi.co/api/v2/pokemon/?limit=50&offset=100', {
      signal: undefined,
    })
  })

  it('一覧の応答を domain の型に変換する', async () => {
    const results = [{ name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon/1/' }]
    const getJson = async () => ({
      count: 1,
      next: null, // 使わない項目は無視する
      results,
    })

    await expect(createPokemonRepository({ getJson }).getList(50, 0)).resolves.toEqual({
      count: 1,
      results,
    })
  })

  it('ID を付けて詳細を取得する', async () => {
    const getJson = jest.fn(async () => ({
      id: 25,
      name: 'pikachu',
      sprites: { front_default: null },
    }))

    await createPokemonRepository({ getJson }).getPokemon(25)

    expect(getJson).toHaveBeenCalledWith('https://pokeapi.co/api/v2/pokemon/25/', {
      signal: undefined,
    })
  })

  it('詳細の応答を domain の型に変換する', async () => {
    const getJson = async () => ({
      id: 25,
      name: 'pikachu',
      sprites: { front_default: 'https://example.com/25.png' },
      weight: 60, // 使わない項目は無視する
    })

    await expect(createPokemonRepository({ getJson }).getPokemon(25)).resolves.toEqual({
      id: 25,
      name: 'pikachu',
      imageUrl: 'https://example.com/25.png',
    })
  })

  it('応答の形が違う場合は FetchError にする', async () => {
    const getJson = async () => ({ unexpected: true })

    await expect(createPokemonRepository({ getJson }).getList(50, 0)).rejects.toThrow(FetchError)
  })

  it('HTTP のエラーは原因を残して FetchError にする', async () => {
    const fetchFn = jest.fn(async () => ({ ok: false, status: 500 }) as Response)
    const repository = createPokemonRepository(createFetchHttpClient(fetchFn))

    await expect(repository.getPokemon(1)).rejects.toMatchObject({
      name: 'FetchError',
      cause: expect.any(HttpStatusError),
    })
  })
})
