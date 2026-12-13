import { ScrollView, StyleSheet } from 'react-native'

import { Spacing } from '@/shared/config'
import { useTheme } from '@/shared/lib'
import { ThemedText } from '@/shared/ui'

export default function TermsScreen() {
  const theme = useTheme()

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      <ThemedText>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut
        labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco
        laboris nisi ut aliquip ex ea commodo consequat.
      </ThemedText>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three },
})
