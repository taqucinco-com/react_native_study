import { createDependency } from '@/shared/lib'

import type { PokeBallCommand } from './pokeBallCommand'

export const [PokeBallCommandProvider, usePokeBallCommand] =
  createDependency<PokeBallCommand>('PokeBallCommand')
