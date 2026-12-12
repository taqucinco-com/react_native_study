import type { RegisterUser } from '@/usecase/user/registerUserUseCase'

import { createDependency } from './createDependency'

export const [RegisterUserProvider, useRegisterUser] =
  createDependency<RegisterUser>('RegisterUser')
