import { createDependency } from '@/shared/lib'

import type { RegisterUser } from './registerUserCommand'

export const [RegisterUserProvider, useRegisterUser] =
  createDependency<RegisterUser>('RegisterUser')
