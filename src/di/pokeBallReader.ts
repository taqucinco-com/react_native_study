import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'

import { createDependency } from './createDependency'

export const [PokeBallReaderProvider, usePokeBallReader] =
  createDependency<PokeBallReader>('PokeBallReader')
