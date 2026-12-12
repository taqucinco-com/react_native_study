import { Stack } from 'expo-router'

export const unstable_settings = { anchor: 'index' }

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: '設定' }} />
      <Stack.Screen name="terms" options={{ title: '利用規約' }} />
    </Stack>
  )
}
