import { screen } from '@testing-library/react-native'

import { renderApp } from './support/renderApp'

describe('設定タブの電池残量', () => {
  it('取得できない端末では「取得できません」と表示する', async () => {
    await renderApp('/settings')

    expect(await screen.findByText('電池残量')).toBeOnTheScreen()
    expect(await screen.findByText('取得できません')).toBeOnTheScreen()
  })
})
