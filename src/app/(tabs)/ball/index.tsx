import { Image } from 'expo-image'
import { ScrollView, StyleSheet, View } from 'react-native'

import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import { ErrorView } from '@/presentation/components/ErrorView'
import { PokeBallButton } from '@/presentation/components/PokeBallButton'
import { Skeleton } from '@/presentation/components/Skeleton'
import { ThemedText } from '@/presentation/components/themed-text'
import { ThemedView } from '@/presentation/components/themed-view'
import {
  useCapturedPokemons,
  useReleasePokemonMutation,
} from '@/presentation/queries/pokeBallQueries'
import { usePokemonDetails } from '@/presentation/queries/pokemonQueries'

export default function BallScreen() {
  const theme = useTheme()
  const captured = useCapturedPokemons()
  const details = usePokemonDetails(captured.data ?? [])
  const release = useReleasePokemonMutation()

  if (captured.isError) return <ErrorView onReload={() => void captured.refetch()} />
  if (captured.data?.length === 0) {
    return (
      <ThemedView style={styles.empty}>
        <ThemedText>モンスターボールに捕獲したポケモンはありません。</ThemedText>
      </ThemedView>
    )
  }
  if (details.isError) return <ErrorView onReload={details.refetchFailed} />
  if (details.isPaused) {
    return <ErrorView message="オフラインです。" onReload={details.refetchFailed} />
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.grid}>
      {!captured.data || details.isPending
        ? Array.from({ length: captured.data?.length ?? 2 }, (_, index) => (
            <View key={index} style={styles.cell}>
              <Skeleton style={styles.image} />
            </View>
          ))
        : details.pokemons.map((pokemon) => (
            <View key={pokemon.id} style={styles.cell}>
              <Image source={pokemon.imageUrl} style={styles.image} contentFit="contain" />
              <ThemedText>{pokemon.name}</ThemedText>
              <PokeBallButton
                captured
                size={48}
                disabled={release.isPending}
                label={`${pokemon.name}を解放する`}
                onPress={() => release.mutate(pokemon.name)}
              />
            </View>
          ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '50%', alignItems: 'center', gap: Spacing.two, padding: Spacing.two },
  image: { width: '100%', height: 120, borderRadius: Spacing.three },
})
