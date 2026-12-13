import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'
import { createDependency } from '@/shared/lib'

export const [PokeBallReaderProvider, usePokeBallReader] =
  createDependency<PokeBallReader>('PokeBallReader')
