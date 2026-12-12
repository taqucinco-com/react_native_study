import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import SettingsScreen from '@/app/(tabs)/settings'
import { BatteryReaderProvider } from '@/di/batteryReader'

const batteryReader = { getLevel: async () => 80 }

const meta = {
  title: 'settings',
  component: SettingsScreen,
  decorators: [
    (Story) => (
      <QueryClientProvider client={new QueryClient()}>
        <BatteryReaderProvider value={batteryReader}>
          <Story />
        </BatteryReaderProvider>
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof SettingsScreen>

export default meta

export const Default: StoryObj<typeof meta> = {}
