import { useEffect } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

import { useTheme } from '@/hooks/use-theme'

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme()
  const opacity = useSharedValue(1)

  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.4, { duration: 700 }), -1, true))
  }, [opacity])

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }))

  return <Animated.View style={[{ backgroundColor: theme.backgroundSelected }, style, animated]} />
}
