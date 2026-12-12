import { defineConfig } from '@playwright/test'

// OS が違うと描画が変わる。golden の作成も比較も、Docker(scripts/vrt.sh)の中だけで行う
if (process.platform !== 'linux') {
  throw new Error('VRT は `npm run vrt` で実行してください(Docker 内で撮ります)。')
}

export default defineConfig({
  testDir: './__tests__/vrt',
  snapshotPathTemplate: '{testDir}/{arg}{ext}',
  // 一致率 99.9% 以上を合格にする(違うピクセルが 0.1% 以下)。
  // 1% では、余白の変更(約 0.2%)を見逃す
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001 } },
  // CI では golden を作らない(コミットし忘れは失敗にする)
  updateSnapshots: process.env.CI ? 'none' : 'missing',
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:6007',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
  },
  webServer: { command: 'node __tests__/vrt/serve.js', url: 'http://127.0.0.1:6007/index.json' },
})
