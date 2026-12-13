import { createDependency } from '@/shared/lib'
import type { PokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'

export const [PokeBallUseCaseProvider, usePokeBallUseCase] =
  createDependency<PokeBallUseCase>('PokeBallUseCase')
