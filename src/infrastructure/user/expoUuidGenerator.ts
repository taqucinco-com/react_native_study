import { randomUUID } from 'expo-crypto'

import type { UuidGenerator } from '@/domain/user/uuidGenerator'

export const expoUuidGenerator: UuidGenerator = {
  generate: () => randomUUID(),
}
