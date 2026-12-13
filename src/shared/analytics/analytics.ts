export type AnalyticsEvent = {
  name: string
  params: Record<string, string | number>
}

export interface Analytics {
  setUserId(userId: string): void
  logEvent(event: AnalyticsEvent): void
}

export const pokeBallEvent = (pokemonName: string, captured: boolean): AnalyticsEvent => ({
  name: 'PokeBall',
  params: { name: pokemonName, capturing: captured ? 1 : 0 },
})
