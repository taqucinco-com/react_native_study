import { Link } from 'expo-router'
import { Pressable, ScrollView, StyleSheet } from 'react-native'

import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import { ThemedText } from '@/presentation/components/themed-text'

export default function SettingsScreen() {
  const theme = useTheme()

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
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
})
