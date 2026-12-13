import { createDependency } from '@/shared/lib'

import type { PokemonRepository } from './pokemonRepository'

export const [PokemonRepositoryProvider, usePokemonRepository] =
  createDependency<PokemonRepository>('PokemonRepository')
