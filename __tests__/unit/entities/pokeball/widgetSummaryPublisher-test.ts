import {
  createLazySnapshotTarget,
  createWidgetSummaryPublisher,
} from '@/entities/pokeball/infrastructure/widgetSummaryPublisher'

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

describe('ウィジェットを使うときに読み込む仕組み', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('ネイティブモジュールがあるときは、ウィジェットを読み込んで更新する', async () => {
    const widget = { updateSnapshot: jest.fn() }
    const load = jest.fn(async () => widget)
    const target = createLazySnapshotTarget({ isAvailable: () => true, load })

    await target.updateSnapshot({ captured: 2, capacity: 3 })

    expect(load).toHaveBeenCalledTimes(1)
    expect(widget.updateSnapshot).toHaveBeenCalledWith({ captured: 2, capacity: 3 })
  })

  it('ネイティブモジュールがないときは、読み込まずに何もしない', async () => {
    const load = jest.fn()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    const target = createLazySnapshotTarget({ isAvailable: () => false, load })

    await expect(target.updateSnapshot({ captured: 1, capacity: 3 })).resolves.toBeUndefined()

    expect(load).not.toHaveBeenCalled()
  })

  it('ネイティブモジュールがないときの警告は、一度だけ出す', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const target = createLazySnapshotTarget({ isAvailable: () => false, load: jest.fn() })

    await target.updateSnapshot({ captured: 1, capacity: 3 })
    await target.updateSnapshot({ captured: 2, capacity: 3 })

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ウィジェット'))
  })

  it('読み込みに失敗したら、更新を呼んだ側へ伝える(createWidgetSummaryPublisher が記録する)', async () => {
    const error = new Error('読み込めない')
    const target = createLazySnapshotTarget({
      isAvailable: () => true,
      load: async () => {
        throw error
      },
    })
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

    await createWidgetSummaryPublisher(target).publish({ captured: 1, capacity: 3 })

    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('ウィジェット'), error)
  })
})
