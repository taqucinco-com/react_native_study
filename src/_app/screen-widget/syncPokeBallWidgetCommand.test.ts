import { createSyncPokeBallWidgetCommand } from '@/_app/screen-widget/syncPokeBallWidgetCommand'

import {
  createFakeSummaryPublisher,
  createInMemoryPokeBallRepository,
  pokemon,
} from '../../../__tests__/support/fakes'

const setup = (ids: number[] = []) => {
  const repository = createInMemoryPokeBallRepository(ids.map(pokemon))
  const summaryPublisher = createFakeSummaryPublisher()
  const sync = createSyncPokeBallWidgetCommand(repository, summaryPublisher)
  return { summaryPublisher, sync }
}

describe('起動時のウィジェットの同期', () => {
  it('保存済みの捕獲数を、ウィジェットに知らせる', async () => {
    const { sync, summaryPublisher } = setup([1, 2])

    await sync()

    expect(summaryPublisher.publish).toHaveBeenCalledTimes(1)
    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 2, capacity: 3 })
  })

  it('何も捕獲していなければ、0匹を知らせる', async () => {
    const { sync, summaryPublisher } = setup()

    await sync()

    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 0, capacity: 3 })
  })

  it('上限まで捕獲していても、そのまま知らせる', async () => {
    const { sync, summaryPublisher } = setup([1, 2, 3])

    await sync()

    expect(summaryPublisher.publish).toHaveBeenCalledWith({ captured: 3, capacity: 3 })
  })
})
