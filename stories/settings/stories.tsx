import type { Meta, StoryObj } from '@storybook/react-native-web-vite'

import SettingsScreen from '@/app/(tabs)/settings'

const meta = {
  title: 'settings',
  component: SettingsScreen,
} satisfies Meta<typeof SettingsScreen>

export default meta

export const Default: StoryObj<typeof meta> = {}
