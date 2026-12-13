import { createRegisterUserCommand } from '@/features/register-user/model/registerUserCommand'

import { createFakeAnalytics } from '../../../../__tests__/support/fakes'

const setup = (saved: string | null = null) => {
  let value = saved
  const analytics = createFakeAnalytics()
  const uuid = { generate: jest.fn(() => 'fixed-uuid') }
  const store = {
    get: async () => value,
    set: async (next: string) => {
      value = next
    },
  }
  return { analytics, uuid, register: createRegisterUserCommand(store, uuid, analytics) }
}

describe('ユーザー登録の command', () => {
  it('初回は UUID を生成して Analytics に設定し、2回目は何もしない', async () => {
    const { register, analytics } = setup()

    await expect(register()).resolves.toEqual({
      status: 'newRegistration',
      userId: 'fixed-uuid',
    })
    await expect(register()).resolves.toEqual({
      status: 'alreadyRegistered',
      userId: 'fixed-uuid',
    })
    expect(analytics.setUserId).toHaveBeenCalledTimes(1)
  })

  it('同時に呼んでも UUID は1回だけ生成する', async () => {
    const { register, uuid } = setup()

    await Promise.all([register(), register()])

    expect(uuid.generate).toHaveBeenCalledTimes(1)
  })
})
