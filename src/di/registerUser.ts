import { createDependency } from '@/shared/lib'
import type { RegisterUser } from '@/usecase/user/registerUserUseCase'

export const [RegisterUserProvider, useRegisterUser] =
  createDependency<RegisterUser>('RegisterUser')
