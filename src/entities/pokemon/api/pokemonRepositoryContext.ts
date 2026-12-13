import { createDependency } from '@/shared/lib'

import type { PokemonRepository } from '../model/pokemonRepository'

export const [PokemonRepositoryProvider, usePokemonRepository] =
  createDependency<PokemonRepository>('PokemonRepository')
