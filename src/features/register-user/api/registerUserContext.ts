import { createDependency } from '@/shared/lib'

import type { RegisterUser } from '../model/registerUserUseCase'

export const [RegisterUserProvider, useRegisterUser] =
  createDependency<RegisterUser>('RegisterUser')
