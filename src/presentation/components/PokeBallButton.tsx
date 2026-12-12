import { Pressable, StyleSheet, View } from 'react-native'

type Props = {
  captured: boolean
  label: string
  onPress: () => void
  disabled?: boolean
  size?: number
}

export function PokeBallButton({ captured, label, onPress, disabled, size = 32 }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: captured, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.ball,
        { width: size, height: size, borderRadius: size / 2 },
        !captured && styles.empty,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.top, captured && styles.topCaptured]} />
      <View style={styles.bottom} />
      <View style={styles.band} />
      <View
        style={[
          styles.center,
          {
            width: size / 3,
            height: size / 3,
            borderRadius: size / 6,
            top: size / 3 - 2,
            left: size / 3 - 2,
          },
        ]}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  ball: { overflow: 'hidden', borderWidth: 2, borderColor: '#222' },
  empty: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  top: { flex: 1, backgroundColor: '#999' },
  topCaptured: { backgroundColor: '#e3350d' },
  bottom: { flex: 1, backgroundColor: '#fff' },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 2,
    marginTop: -1,
    backgroundColor: '#222',
  },
  center: { position: 'absolute', backgroundColor: '#fff', borderWidth: 2, borderColor: '#222' },
})
