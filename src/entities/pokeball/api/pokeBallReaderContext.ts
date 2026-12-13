import { createDependency } from '@/shared/lib'

import type { PokeBallReader } from '../model/pokeBallRepository'

export const [PokeBallReaderProvider, usePokeBallReader] =
  createDependency<PokeBallReader>('PokeBallReader')
