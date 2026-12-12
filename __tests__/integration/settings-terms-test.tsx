import { screen, userEvent } from '@testing-library/react-native'

import { renderApp } from './support/renderApp'

describe('設定タブ', () => {
  it('「利用規約」をタップすると次の画面に遷移し、本文を表示する', async () => {
    await renderApp('/settings')
    // renderRouter は Jest の偽のタイマーを使う
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    expect(screen).toHavePathname('/settings')
    expect(screen.queryByText(/^Lorem ipsum/)).toBeNull()

    await user.press(screen.getByRole('link', { name: /利用規約/ }))

    expect(screen).toHavePathname('/settings/terms')
    expect(await screen.findByText(/^Lorem ipsum/)).toBeOnTheScreen()
  })
})
