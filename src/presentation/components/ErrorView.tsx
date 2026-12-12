import { Pressable, StyleSheet } from 'react-native'

import { Spacing } from '@/constants/theme'
import { ThemedText } from '@/presentation/components/themed-text'
import { ThemedView } from '@/presentation/components/themed-view'

export function ErrorView({
  message = 'エラーが発生しました。',
  onReload,
}: {
  message?: string
  onReload: () => void
}) {
  return (
    <ThemedView style={styles.container}>
      <ThemedText>{message}</ThemedText>
      <Pressable
        accessibilityRole="button"
        onPress={onReload}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          再読み込み
        </ThemedText>
      </Pressable>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  button: {
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  buttonText: { color: '#fff' },
  pressed: { opacity: 0.7 },
})
