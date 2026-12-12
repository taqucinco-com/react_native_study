import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository'

import { createDependency } from './createDependency'

export const [PokemonRepositoryProvider, usePokemonRepository] =
  createDependency<PokemonRepository>('PokemonRepository')
