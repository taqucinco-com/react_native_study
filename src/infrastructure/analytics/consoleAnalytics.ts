import type { Analytics } from '@/domain/analytics/analytics'

/** Firebase などを導入するときは、この実装を差し替える */
export const consoleAnalytics: Analytics = {
  setUserId: (userId) => console.log('[analytics] setUserId', userId),
  logEvent: (event) => console.log('[analytics] logEvent', event.name, event.params),
}
