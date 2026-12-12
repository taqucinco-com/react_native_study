import { useSnackbar } from '../stores/snackbarStore'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BottomTabInset, Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import { ThemedText } from '@/presentation/components/themed-text'

const DURATION_MS = 3000

export function Snackbar() {
  const snackbar = useSnackbar((state) => state.snackbar)
  const dismiss = useSnackbar((state) => state.dismiss)
  const insets = useSafeAreaInsets()
  const theme = useTheme()

  useEffect(() => {
    if (!snackbar) return
    const timer = setTimeout(dismiss, DURATION_MS)
    return () => clearTimeout(timer)
  }, [snackbar, dismiss])

  if (!snackbar) return null

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor: theme.text, bottom: insets.bottom + BottomTabInset + Spacing.three },
      ]}>
      <ThemedText type="small" themeColor="background">
        {snackbar.message}
      </ThemedText>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    pointerEvents: 'none',
    left: Spacing.three,
    right: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
})
