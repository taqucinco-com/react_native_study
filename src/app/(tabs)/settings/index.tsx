import { Link } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Spacing } from '@/shared/config'
import { useBatteryLevel } from '@/shared/device'
import { useTheme } from '@/shared/lib'
import { ThemedText } from '@/shared/ui'

export default function SettingsScreen() {
  const theme = useTheme()
  const { data: batteryLevel } = useBatteryLevel()

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic">
      <Link href="/settings/terms" asChild>
        <Pressable accessibilityRole="link" style={styles.row}>
          <ThemedText>利用規約</ThemedText>
          <ThemedText themeColor="textSecondary">›</ThemedText>
        </Pressable>
      </Link>
      <View accessibilityRole="summary" style={styles.row}>
        <ThemedText>電池残量</ThemedText>
        <ThemedText themeColor="textSecondary" testID="battery-level">
          {batteryLevel === undefined
            ? ''
            : batteryLevel === null
              ? '取得できません'
              : `${batteryLevel}%`}
        </ThemedText>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
})
