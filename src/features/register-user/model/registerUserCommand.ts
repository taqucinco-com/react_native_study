import type { Analytics } from '@/shared/analytics'
import type { UserIdStore } from '@/entities/user'
import type { UuidGenerator } from '@/shared/uuid'

export type Registration = {
  status: 'newRegistration' | 'alreadyRegistered'
  userId: string
}

/** 初回起動なら UUID を生成して保存し、Analytics に設定する */
export type RegisterUser = () => Promise<Registration>

export function createRegisterUserCommand(
  store: UserIdStore,
  uuid: UuidGenerator,
  analytics: Analytics,
): RegisterUser {
  let inFlight: Promise<Registration> | null = null

  const run = async (): Promise<Registration> => {
    const saved = await store.get()
    if (saved) return { status: 'alreadyRegistered', userId: saved }

    const userId = uuid.generate()
    await store.set(userId)
    analytics.setUserId(userId)
    return { status: 'newRegistration', userId }
  }

  // 同時に呼ばれても UUID が2回生成されないようにする
  return () => {
    inFlight ??= run().finally(() => {
      inFlight = null
    })
    return inFlight
  }
}
