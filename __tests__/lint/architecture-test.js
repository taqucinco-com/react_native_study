/**
 * アーキテクチャのガードレールが効いていることを確かめる。
 * eslint.config.js や eslint-rules/ を緩めると、ここが失敗する。
 *
 * ESLint の設定は Jest 上で読み込めないので、node のテストランナーで実行する(npm run test:architecture)。
 */
const assert = require('node:assert/strict')
const { describe, it } = require('node:test')

const { ESLint } = require('eslint')

const GUARDS = ['local/architecture', 'no-restricted-globals', 'no-restricted-properties']

/**
 * 型の情報を使う検査は、tsconfig の対象として実在するファイルしか読めない(project service)。
 * ファイルを作らずに検査するので、依存の検査では型の情報を使わない。
 * 型の情報を使う検査は、tsconfig の外のファイル(default project)として読ませる。
 */
const TYPE_AWARE = ['src/presentation/probe.ts', 'src/presentation/probe.tsx']
const eslint = new ESLint({
  overrideConfig: {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: false } },
    rules: {
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-misused-promises': 'off',
    },
  },
})
const typeAwareEslint = new ESLint({
  overrideConfig: {
    files: TYPE_AWARE,
    languageOptions: { parserOptions: { projectService: { allowDefaultProject: TYPE_AWARE } } },
  },
})

/** ファイルは作らず、そのパスにあるものとして検査する */
async function violations(filePath, code) {
  const [result] = await eslint.lintText(`${code}\n`, { filePath })
  return result.messages.filter((message) => message.fatal || GUARDS.includes(message.ruleId))
}

const load = (specifier) => `import '${specifier}'`

const REJECTED = [
  // 依存の向き
  ['src/domain/probe.ts', load('@/usecase/user/registerUserUseCase')],
  ['src/domain/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('../infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('@/domain/../infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('@/hooks/use-theme')],
  ['src/usecase/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/usecase/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/usecase/probe.ts', load('@/app/_layout')],
  ['src/infrastructure/probe.ts', load('@/usecase/user/registerUserUseCase')],
  ['src/infrastructure/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/infrastructure/probe.ts', load('@/di/registerUser')],
  ['src/presentation/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/presentation/probe.ts', load('@/di/composition/container')],
  ['src/presentation/probe.ts', load('@/app/_layout')],
  ['src/app/probe.tsx', load('@/infrastructure/http/httpClient')],
  ['src/app/probe.tsx', load('@/di/composition/container')],
  ['src/app/(tabs)/_layout.tsx', load('@/di/composition/container')],
  ['src/app/_layout.tsx', load('@/infrastructure/http/httpClient')],
  ['src/di/probe.ts', load('@/di/composition/container')],
  ['src/hooks/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/di/composition/probe.ts', load('@/app/_layout')],
  // テストなど、src の外のコード
  ['src/presentation/probe.ts', load('../../__tests__/unit/support/fakes')],
  // 層が定義されていないフォルダ
  ['src/utils/probe.ts', 'export const value = 1'],
  ['src/presentation/probe.ts', load('@/utils/probe')],
  // 生成物の置き場所でも、依存の向きは守る
  ['src/domain/generated/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/presentation/generated/probe.ts', load('@/infrastructure/http/httpClient')],
  // 抜け道になる書き方
  ['src/presentation/probe.ts', "export * from '@/infrastructure/http/httpClient'"],
  [
    'src/presentation/probe.ts',
    "export type { HttpClient } from '@/infrastructure/http/httpClient'",
  ],
  [
    'src/presentation/probe.ts',
    "export const f = () => import('@/infrastructure/http/httpClient')",
  ],
  [
    'src/presentation/probe.ts',
    "export const f = () => require('@/infrastructure/http/httpClient')",
  ],
  [
    'src/presentation/probe.ts',
    "export type T = import('@/infrastructure/http/httpClient').HttpClient",
  ],
  ['src/presentation/probe.ts', 'export const f = (name: string) => import(name)'],
  ['src/presentation/probe.ts', 'export const load = require'],
  [
    'src/presentation/probe.ts',
    "// eslint-disable-next-line\nimport '@/infrastructure/http/httpClient'",
  ],
  ['src/presentation/probe.ts', "/* eslint-disable */\nimport '@/infrastructure/http/httpClient'"],
  [
    'src/presentation/probe.ts',
    "export const f = () => module.require('@/infrastructure/http/httpClient')",
  ],
  // 外部ライブラリ
  ['src/domain/probe.ts', load('zod')],
  ['src/domain/probe.ts', load('lodash')],
  ['src/usecase/probe.ts', load('react')],
  ['src/presentation/probe.ts', load('expo-sqlite')],
  ['src/app/probe.tsx', load('expo-sqlite/kv-store')],
  // 型だけを許す依存
  [
    'src/presentation/probe.ts',
    "export { createRegisterUserUseCase } from '@/usecase/user/registerUserUseCase'",
  ],
  ['src/di/probe.ts', "export * from '@/domain/errors'"],
  // 書き込みできる port
  [
    'src/presentation/probe.ts',
    "export type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository'",
  ],
  ['src/app/probe.tsx', "export type * from '@/domain/pokeball/pokeBallRepository'"],
  // グローバル経由の依存
  ['src/presentation/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/app/probe.tsx', "export const f = () => globalThis.fetch('https://example.com')"],
  ['src/domain/probe.ts', 'export const now = () => new Date()'],
  ['src/usecase/probe.ts', 'export const random = () => Math.random()'],
  // src の外の層: ウィジェット
  ['widgets/probe.tsx', load('@/infrastructure/http/httpClient')],
  ['widgets/probe.tsx', load('@/di/composition/container')],
  ['widgets/probe.tsx', load('@/di/registerUser')],
  ['widgets/probe.tsx', load('@/presentation/components/themed-text')],
  ['widgets/probe.tsx', load('@/domain/errors')],
  ['widgets/probe.tsx', load('expo-sqlite')],
  ['widgets/probe.tsx', "export const f = () => fetch('https://example.com')"],
  ['widgets/probe.tsx', "/* eslint-disable */\nimport '@/infrastructure/http/httpClient'"],
  ['src/presentation/probe.ts', load('../../widgets/MyWidget')],
  // modules/: 画面側と domain は直接使えない。modules/ も domain や infrastructure に依存しない
  ['src/presentation/probe.ts', load('../../modules/battery/src/BatteryModule')],
  ['src/app/probe.tsx', load('@/../modules/battery/src/BatteryModule')],
  ['src/domain/probe.ts', load('../../modules/battery/src/BatteryModule')],
  ['modules/battery/src/probe.ts', load('@/domain/errors')],
  ['modules/battery/src/probe.ts', load('@/infrastructure/http/httpClient')],
  ['modules/battery/src/probe.ts', load('expo-sqlite')],
  // src の外の層: story と Storybook の設定
  ['stories/settings/stories.tsx', load('@/infrastructure/http/httpClient')],
  ['stories/settings/stories.tsx', load('@/di/composition/container')],
  ['stories/settings/stories.tsx', load('../../src/di/composition/container')],
  ['stories/settings/stories.tsx', load('../../__tests__/integration/support/renderApp')],
  ['stories/settings/stories.tsx', load('../../widgets/MyWidget')],
  ['stories/settings/stories.tsx', load('expo-sqlite')],
  [
    'stories/settings/stories.tsx',
    "export type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository'",
  ],
  ['stories/settings/stories.tsx', "export const f = () => fetch('https://example.com')"],
  ['.storybook/preview.tsx', load('@/infrastructure/http/httpClient')],
  ['.storybook/preview.tsx', "// eslint-disable-next-line\nimport '@/di/composition/container'"],
]

/** 型の情報を使う検査と、警告で済ませない検査。指定したルールで止まることを確かめる */
const REJECTED_BY_RULE = [
  [
    'src/presentation/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  p()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  // mutation の onSettled で invalidate の Promise を返し忘れた形
  [
    'src/presentation/probe.ts',
    'export const onSettled = (invalidate: () => Promise<void>) => () => {\n  invalidate()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  [
    'src/presentation/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  if (p()) return 1\n  return 0\n}',
    '@typescript-eslint/no-misused-promises',
  ],
  [
    'src/presentation/probe.ts',
    'export const value: any = 1',
    '@typescript-eslint/no-explicit-any',
  ],
  [
    'src/presentation/probe.ts',
    '// @ts-ignore\nexport const value: number = "1"',
    '@typescript-eslint/ban-ts-comment',
  ],
  [
    'src/presentation/probe.tsx',
    "import { useEffect } from 'react'\n\nexport function useProbe(value: number) {\n  useEffect(() => {\n    console.log(value)\n  }, [])\n}",
    'react-hooks/exhaustive-deps',
  ],
]

const ACCEPTED = [
  ['src/domain/probe.ts', load('./errors')],
  ['src/usecase/probe.ts', load('@/domain/errors')],
  ['src/infrastructure/probe.ts', load('expo-sqlite')],
  ['src/infrastructure/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/presentation/probe.ts', load('@/di/registerUser')],
  [
    'src/presentation/probe.ts',
    "export type { RegisterUser } from '@/usecase/user/registerUserUseCase'",
  ],
  [
    'src/presentation/probe.ts',
    "export type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'",
  ],
  ['src/app/_layout.tsx', load('@/di/composition/container')],
  ['src/di/composition/probe.ts', load('@/infrastructure/http/httpClient')],
  ['widgets/probe.tsx', load('@/constants/theme')],
  ['widgets/probe.tsx', "export type { PokemonResource } from '@/domain/pokemon/pokemon'"],
  ['widgets/probe.tsx', load('expo-widgets')],
  ['src/infrastructure/probe.ts', load('../../widgets/MyWidget')],
  ['src/infrastructure/probe.ts', load('../../modules/battery/src/BatteryModule')],
  ['modules/battery/src/probe.ts', load('expo')],
  ['stories/settings/stories.tsx', load('@/app/(tabs)/settings')],
  ['stories/settings/stories.tsx', load('@/di/composition/DependenciesProvider')],
  ['stories/settings/stories.tsx', load('@/di/registerUser')],
  ['stories/settings/stories.tsx', load('../support/fakes')],
  ['stories/settings/stories.tsx', load('../../__tests__/unit/support/fakes')],
  [
    'stories/settings/stories.tsx',
    "export { createRegisterUserUseCase } from '@/usecase/user/registerUserUseCase'",
  ],
  [
    'stories/settings/stories.tsx',
    "export type { RegisterUser } from '@/usecase/user/registerUserUseCase'",
  ],
  ['.storybook/main.ts', load('node:url')],
]

describe('アーキテクチャのガードレール', () => {
  for (const [filePath, code] of REJECTED) {
    it(`止める: ${filePath}: ${code}`, async () => {
      // 構文エラーで止まったものは数えない(ルールが効かなくても通ってしまう)
      const messages = await violations(filePath, code)
      assert.ok(
        messages.some((m) => !m.fatal),
        JSON.stringify(messages),
      )
    })
  }

  for (const [filePath, code, ruleId] of REJECTED_BY_RULE) {
    it(`止める(${ruleId}): ${filePath}`, async () => {
      const [result] = await typeAwareEslint.lintText(`${code}\n`, { filePath })
      const matched = result.messages.filter((m) => m.ruleId === ruleId && m.severity === 2)
      assert.notEqual(matched.length, 0, JSON.stringify(result.messages))
    })
  }

  for (const [filePath, code] of ACCEPTED) {
    it(`通す: ${filePath}: ${code}`, async () => {
      assert.deepEqual(await violations(filePath, code), [])
    })
  }
})
