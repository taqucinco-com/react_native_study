import { randomUUID } from 'expo-crypto'

import type { UuidGenerator } from '../uuidGenerator'

export const expoUuidGenerator: UuidGenerator = {
  generate: () => randomUUID(),
}
