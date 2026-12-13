import { consoleAnalytics } from '@/shared/analytics/infrastructure/consoleAnalytics'

describe('consoleAnalytics', () => {
  let log: jest.SpyInstance

  beforeEach(() => {
    log = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => log.mockRestore())

  it('ユーザー ID を出力する', () => {
    consoleAnalytics.setUserId('user-1')

    expect(log).toHaveBeenCalledWith('[analytics] setUserId', 'user-1')
  })

  it('イベントの名前と引数を出力する', () => {
    consoleAnalytics.logEvent({ name: 'poke_ball_captured', params: { name: 'pikachu' } })

    expect(log).toHaveBeenCalledWith('[analytics] logEvent', 'poke_ball_captured', {
      name: 'pikachu',
    })
  })
})
