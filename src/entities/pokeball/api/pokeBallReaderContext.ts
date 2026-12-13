import { createDependency } from '@/shared/lib'

import type { PokeBallReader } from './pokeBallRepository'

export const [PokeBallReaderProvider, usePokeBallReader] =
  createDependency<PokeBallReader>('PokeBallReader')
