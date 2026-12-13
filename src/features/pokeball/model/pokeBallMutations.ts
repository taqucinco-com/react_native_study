import { useMutation, useQueryClient } from '@tanstack/react-query'

import { PokeBallFullError, pokeBallKey } from '@/entities/pokeball'
import type { PokemonResource } from '@/entities/pokemon'
import { useSnackbar } from '@/shared/ui'

import { usePokeBallCommand } from './pokeBallCommandContext'

function usePokeBallErrorHandler() {
  const show = useSnackbar((state) => state.show)
  return (error: Error) => {
    if (!(error instanceof PokeBallFullError)) console.error(error)
    show(error instanceof PokeBallFullError ? error.message : '操作に失敗しました。')
  }
}

export function useTogglePokeBallMutation() {
  const pokeBall = usePokeBallCommand()
  const queryClient = useQueryClient()
  const show = useSnackbar((state) => state.show)
  const handleError = usePokeBallErrorHandler()

  return useMutation({
    mutationFn: (pokemon: PokemonResource) => pokeBall.toggle(pokemon),
    networkMode: 'always',
    onSuccess: (result, pokemon) => {
      if (result === 'captured') show(`${pokemon.name}を捕獲しました。`)
    },
    onError: handleError,
    // Promise を返すと、読み直しが終わるまで mutation が完了しない
    onSettled: () => queryClient.invalidateQueries({ queryKey: pokeBallKey }),
  })
}

export function useReleasePokemonMutation() {
  const pokeBall = usePokeBallCommand()
  const queryClient = useQueryClient()
  const show = useSnackbar((state) => state.show)
  const handleError = usePokeBallErrorHandler()

  return useMutation({
    mutationFn: (name: string) => pokeBall.release(name),
    networkMode: 'always',
    onSuccess: (released) => {
      if (released) show('リリースしました。')
    },
    onError: handleError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: pokeBallKey }),
  })
}
