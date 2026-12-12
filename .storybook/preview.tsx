import type { Preview } from '@storybook/react-native-web-vite'
import type { ReactNode } from 'react'
import { View, useWindowDimensions } from 'react-native'

/** アプリではナビゲーターが画面の高さを与える。story でも同じように画面全体を埋める。 */
function ScreenFrame({ children }: { children: ReactNode }) {
  const { height } = useWindowDimensions()
  return <View style={{ height }}>{children}</View>
}

const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <ScreenFrame>
        <Story />
      </ScreenFrame>
    ),
  ],
}

export default preview
