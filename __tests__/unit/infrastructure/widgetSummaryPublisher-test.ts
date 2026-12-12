import { createWidgetSummaryPublisher } from '@/infrastructure/widget/widgetSummaryPublisher'

describe('ウィジェットへの通知の実装', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('捕獲した数と上限を、ウィジェットの props にして更新する', async () => {
    const widget = { updateSnapshot: jest.fn() }
    const publisher = createWidgetSummaryPublisher(widget)

    await publisher.publish({ captured: 2, capacity: 3 })

    expect(widget.updateSnapshot).toHaveBeenCalledTimes(1)
    expect(widget.updateSnapshot).toHaveBeenCalledWith({ captured: 2, capacity: 3 })
  })

  it('更新に失敗しても reject せず、失敗を記録する', async () => {
    const error = new Error('更新できない')
    const widget = {
      updateSnapshot: jest.fn(() => {
        throw error
      }),
    }
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
    const publisher = createWidgetSummaryPublisher(widget)

    await expect(publisher.publish({ captured: 1, capacity: 3 })).resolves.toBeUndefined()

    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('ウィジェット'), error)
  })
})
