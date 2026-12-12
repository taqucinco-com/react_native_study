import type { PokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'

import { createDependency } from './createDependency'

export const [PokeBallUseCaseProvider, usePokeBallUseCase] =
  createDependency<PokeBallUseCase>('PokeBallUseCase')
