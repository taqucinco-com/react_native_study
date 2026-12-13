import type { AnalyticsEvent } from '@/shared/analytics'

export const pokeBallEvent = (pokemonName: string, captured: boolean): AnalyticsEvent => ({
  name: 'PokeBall',
  params: { name: pokemonName, capturing: captured ? 1 : 0 },
})
