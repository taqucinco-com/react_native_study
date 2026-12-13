export type AnalyticsEvent = {
  name: string
  params: Record<string, string | number>
}

export interface Analytics {
  setUserId(userId: string): void
  logEvent(event: AnalyticsEvent): void
}
