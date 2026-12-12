import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Spacing } from '@/constants/theme'
import type { PokemonResource } from '@/domain/pokemon/pokemon'
import { useTheme } from '@/hooks/use-theme'
import { ErrorView } from '@/presentation/components/ErrorView'
import { PokeBallButton } from '@/presentation/components/PokeBallButton'
import { Skeleton } from '@/presentation/components/Skeleton'
import { ThemedText } from '@/presentation/components/themed-text'
import {
  useCapturedPokemons,
  useTogglePokeBallMutation,
} from '@/presentation/queries/pokeBallQueries'
import { usePokemonList, useRefreshPokemonList } from '@/presentation/queries/pokemonQueries'

export default function HomeScreen() {
  const theme = useTheme()
  const list = usePokemonList()
  const { isRefreshing, refresh } = useRefreshPokemonList()
  const captured = useCapturedPokemons()
  const toggle = useTogglePokeBallMutation()

  const background = { backgroundColor: theme.background }

  if (!list.data) {
    // オフラインでは取得が「一時停止」になり、エラーにはならない
    if (list.fetchStatus === 'paused') {
      return <ErrorView message="オフラインです。" onReload={() => void list.refetch()} />
    }
    if (list.isError) return <ErrorView onReload={() => void list.refetch()} />
    return (
      <ScrollView style={background} contentInsetAdjustmentBehavior="automatic">
        {Array.from({ length: 10 }, (_, index) => (
          <Skeleton key={index} style={styles.skeleton} />
        ))}
      </ScrollView>
    )
  }

  const pokemons = list.data.pages.flatMap((page) => page.results)
  // 「捕獲済みか」は保存せず、描画のたびに計算する
  const capturedNames = new Set(captured.data?.map(({ name }) => name))

  const loadMore = () => {
    // 更新中に次ページを要求すると、更新の取得が打ち切られる
    if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) {
      void list.fetchNextPage()
    }
  }

  return (
    <FlatList
      style={background}
      contentInsetAdjustmentBehavior="automatic"
      data={pokemons}
      extraData={[captured.data, toggle.isPending]}
      keyExtractor={(pokemon) => pokemon.name}
      renderItem={({ item }) => (
        <PokemonListItem
          pokemon={item}
          captured={capturedNames.has(item.name)}
          disabled={!captured.data || toggle.isPending}
          onToggle={toggle.mutate}
        />
      )}
      refreshing={isRefreshing && list.fetchStatus !== 'paused'}
      onRefresh={() => void refresh()}
      onEndReached={loadMore}
      onEndReachedThreshold={1}
      ListFooterComponent={
        list.isFetchingNextPage ? (
          <ActivityIndicator style={styles.footer} />
        ) : list.isFetchNextPageError ? (
          <Pressable
            accessibilityRole="button"
            style={styles.footer}
            onPress={() => void list.fetchNextPage()}>
            <ThemedText type="linkPrimary">読み込みに失敗しました。再試行</ThemedText>
          </Pressable>
        ) : undefined
      }
    />
  )
}

type PokemonListItemProps = {
  pokemon: PokemonResource
  captured: boolean
  disabled: boolean
  onToggle: (pokemon: PokemonResource) => void
}

function PokemonListItem({ pokemon, captured, disabled, onToggle }: PokemonListItemProps) {
  const theme = useTheme()

  return (
    <View style={[styles.row, { borderBottomColor: theme.backgroundSelected }]}>
      <ThemedText>{pokemon.name}</ThemedText>
      <PokeBallButton
        captured={captured}
        disabled={disabled}
        label={`${pokemon.name}を${captured ? '解放する' : '捕獲する'}`}
        onPress={() => onToggle(pokemon)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  skeleton: { height: 32, margin: Spacing.three, borderRadius: Spacing.two },
  footer: { padding: Spacing.three, alignItems: 'center' },
})
