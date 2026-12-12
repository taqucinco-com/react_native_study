import { expect, test } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

type IndexEntry = { id: string; name: string; type: 'story' | 'docs'; importPath: string }

// ビルド済みの Storybook から story の一覧を読む。story を足すと、撮る対象も増える
const index: { entries: Record<string, IndexEntry> } = JSON.parse(
  readFileSync(join(__dirname, '../../storybook-static/index.json'), 'utf8'),
)
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story')

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme })

    for (const { id, name, importPath } of stories) {
      // stories/<ルート>/stories.tsx の画像は __tests__/vrt/<ルート>/ に置く(ルートは expo-router-sitemap の階層)
      const route = dirname(importPath)
        .split('/')
        .filter((part) => part !== '.')
        .slice(1)
      // Default 以外の story は、ファイル名に story 名を入れて区別する
      const variant = name === 'Default' ? '' : `${name.replaceAll(' ', '-').toLowerCase()}-`
      const file = `${variant}${colorScheme}.png`

      test([...route, name].join('/'), async ({ page }) => {
        await page.goto(`/iframe.html?id=${id}&viewMode=story`)
        // 描画に失敗した story を、エラー画面のまま golden にしない
        await expect(page.locator('body')).toHaveClass(/sb-show-main/)
        await expect(page.locator('#storybook-root > *').first()).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        // 画像の読み込みが終わる前に撮ると、環境の速さで写り方が変わる
        await page.waitForFunction(() => [...document.images].every((image) => image.complete))

        // 今回撮った画像を、成否にかかわらず golden の隣に残す
        const actual = join(__dirname, ...route, `__${file}`)
        mkdirSync(dirname(actual), { recursive: true })
        await page.screenshot({ path: actual, animations: 'disabled', scale: 'css' })

        await expect(page).toHaveScreenshot([...route, `golden-${file}`])
      })
    }
  })
}
