export type AnalyticsEvent = {
  name: string
  params: Record<string, string | number>
}

export type Analytics = {
  setUserId(userId: string): void
  logEvent(event: AnalyticsEvent): void
}
