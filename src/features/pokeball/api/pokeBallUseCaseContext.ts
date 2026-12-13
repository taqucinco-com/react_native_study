import { createDependency } from '@/shared/lib'

import type { PokeBallUseCase } from '../model/pokeBallUseCase'

export const [PokeBallUseCaseProvider, usePokeBallUseCase] =
  createDependency<PokeBallUseCase>('PokeBallUseCase')
