import type { StorybookConfig } from '@storybook/react-native-web-vite'
import { fileURLToPath } from 'node:url'

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

const config: StorybookConfig = {
  framework: '@storybook/react-native-web-vite',
  stories: ['../stories/**/stories.tsx'],
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    resolve: {
      ...viteConfig.resolve,
      alias: [
        // story はルーターの外で描画するので、expo-router を差し替える
        { find: /^expo-router$/, replacement: fromHere('./mocks/expo-router.tsx') },
        { find: /^expo-image$/, replacement: fromHere('./mocks/expo-image.tsx') },
        { find: /^@\/assets\//, replacement: fromHere('../assets/') },
        { find: /^@\/modules\//, replacement: fromHere('../modules/') },
        { find: /^@\//, replacement: fromHere('../src/') },
      ],
    },
  }),
}

export default config
