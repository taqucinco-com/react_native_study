/**
 * アーキテクチャ(FSD)のガードレールが効いていることを確かめる。
 * eslint.config.js や eslint-rules/ を緩めると、ここが失敗する。
 *
 * ESLint の設定は Jest 上で読み込めないので、node のテストランナーで実行する(npm run test:architecture)。
 */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { describe, it } = require('node:test')

const { ESLint } = require('eslint')

const GUARDS = ['local/architecture', 'no-restricted-globals', 'no-restricted-properties']

/**
 * 型の情報を使う検査は、tsconfig の対象として実在するファイルしか読めない(project service)。
 * ファイルを作らずに検査するので、依存の検査では型の情報を使わない。
 * 型の情報を使う検査は、tsconfig の外のファイル(default project)として読ませる。
 */
const TYPE_AWARE = ['src/shared/ui/probe.ts', 'src/shared/ui/probe.tsx']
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
  // 層の順序: 下の層は上の層を使えない
  ['src/shared/ui/probe.ts', load('@/entities/pokemon')],
  ['src/shared/ui/probe.ts', load('@/features/pokeball')],
  ['src/entities/pokemon/model/probe.ts', load('@/features/pokeball')],
  ['src/entities/pokemon/api/probe.ts', load('@/app/(tabs)/ball')],
  ['src/features/pokeball/api/probe.ts', load('@/app/(tabs)/ball')],
  ['src/features/pokeball/api/probe.ts', load('@/_app/di/container')],
  ['src/app/probe.tsx', load('@/_app/di/container')],
  ['src/app/(tabs)/_layout.tsx', load('@/_app/RootLayout')],
  ['src/app/probe.tsx', load('@/app/(tabs)/ball')],
  ['src/shared/ui/probe.ts', load('../../entities/pokemon')],
  ['src/shared/ui/probe.ts', load('@/shared/../entities/pokemon')],
  // 同じ層のほかの slice
  ['src/features/pokeball/api/probe.ts', load('@/features/register-user')],
  ['src/entities/pokemon/api/probe.ts', load('@/entities/pokeball')],
  ['src/entities/pokeball/model/probe.ts', load('../../pokemon')],
  // cross-import(@x)は、名前の slice からだけ
  ['src/entities/user/model/probe.ts', load('@/entities/pokemon/@x/pokeball')],
  ['src/features/pokeball/model/probe.ts', load('@/entities/pokemon/@x/pokeball')],
  ['src/app/probe.tsx', load('@/entities/pokemon/@x/pokeball')],
  // @x に書けるのは、同じ slice の model の型の再公開だけ
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export { pokemonResourceSchema } from '../model/pokemon'",
  ],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export { pokemonResourceSchema, type PokemonResource } from '../model/pokemon'",
  ],
  ['src/entities/pokemon/@x/pokeball.ts', "export * from '../model/pokemon'"],
  ['src/entities/pokemon/@x/pokeball.ts', "export type * from '../model/pokemon'"],
  ['src/entities/pokemon/@x/pokeball.ts', 'export type PokemonId = number'],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export const isPikachu = (n: string) => n === 'pikachu'",
  ],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "import type { PokemonResource } from '../model/pokemon'\n\nexport type { PokemonResource }",
  ],
  ['src/entities/pokemon/@x/pokeball.ts', load('../model/pokemon')],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export type { PokemonDetail } from '../api/pokemonQueries'",
  ],
  ['src/entities/pokemon/@x/pokeball.ts', "export type { HttpClient } from '@/shared/api'"],
  // @x を置けるのは entities だけ。features どうしは @x でもつながない
  [
    'src/features/register-user/@x/pokeball.ts',
    "export type { RegisterUser } from '../model/registerUserUseCase'",
  ],
  [
    'src/features/pokeball/model/probe.ts',
    "import type { RegisterUser } from '@/features/register-user/@x/pokeball'",
  ],
  // 公開 API(index.ts)を通さない import
  ['src/app/probe.tsx', load('@/entities/pokemon/model/pokemon')],
  ['src/app/probe.tsx', load('@/shared/ui/ErrorView')],
  ['src/features/pokeball/api/probe.ts', load('@/entities/pokeball/api/pokeBallQueries')],
  ['src/shared/ui/probe.ts', load('@/shared/config/theme')],
  ['src/shared/ui/probe.ts', load('../config/theme')],
  // 同じ slice の中は相対パスで。自分の index.ts を通すと循環する
  ['src/entities/pokemon/api/probe.ts', load('@/entities/pokemon')],
  ['src/entities/pokemon/api/probe.ts', load('@/entities/pokemon/model/pokemon')],
  ['src/entities/pokemon/api/probe.ts', load('..')],
  ['src/shared/ui/probe.ts', load('.')],
  // slice の中の segment の向き
  ['src/entities/pokemon/model/probe.ts', load('../api/pokemonQueries')],
  ['src/entities/pokemon/model/probe.ts', load('../infrastructure/pokemonRepository')],
  ['src/features/pokeball/model/probe.ts', load('../ui/PokeBallButton')],
  ['src/entities/pokemon/api/probe.ts', load('../infrastructure/pokemonRepository')],
  ['src/entities/pokemon/index.ts', "export * from './infrastructure'"],
  ['src/entities/pokemon/infrastructure/probe.ts', load('../api/pokemonQueries')],
  // port の実装(infrastructure)は、組み立て(_app/di)だけが使う
  ['src/app/probe.tsx', load('@/entities/pokeball/infrastructure')],
  ['src/_app/RootLayout.tsx', load('@/entities/pokeball/infrastructure')],
  ['src/features/pokeball/model/probe.ts', load('@/entities/pokeball/infrastructure')],
  ['src/entities/pokemon/infrastructure/probe.ts', load('@/entities/pokeball/infrastructure')],
  // 層や segment に当てはまらないファイル
  ['src/utils/probe.ts', 'export const value = 1'],
  // shared は実装も segment の直下に置く。infrastructure/ は作らない
  ['src/shared/api/infrastructure/probe.ts', 'export const value = 1'],
  ['src/_app/di/probe.ts', load('@/shared/api/infrastructure')],
  ['src/shared/probe.ts', 'export const value = 1'],
  ['src/entities/probe.ts', 'export const value = 1'],
  ['src/entities/pokemon.ts', 'export const value = 1'],
  ['src/entities/pokemon/probe.ts', 'export const value = 1'],
  ['src/entities/pokemon/services/probe.ts', 'export const value = 1'],
  ['src/entities/pokemon/infrastructure.ts', 'export const value = 1'],
  ['src/widgets/probe.ts', 'export const value = 1'],
  ['src/processes/probe.ts', 'export const value = 1'],
  ['src/app/probe.tsx', load('@/utils/probe')],
  // テストなど、src の外のコード
  ['src/shared/ui/probe.ts', load('../../../__tests__/unit/support/fakes')],
  // 生成物の置き場所でも、依存の向きは守る
  ['src/shared/api/generated/probe.ts', load('@/entities/pokemon')],
  // 抜け道になる書き方
  ['src/app/probe.tsx', "export * from '@/entities/pokemon/model/pokemon'"],
  ['src/app/probe.tsx', "export type { PokemonResource } from '@/entities/pokemon/model/pokemon'"],
  ['src/app/probe.tsx', "export const f = () => import('@/entities/pokeball/infrastructure')"],
  ['src/app/probe.tsx', "export const f = () => require('@/entities/pokeball/infrastructure')"],
  [
    'src/app/probe.tsx',
    "export type T = import('@/entities/pokemon/model/pokemon').PokemonResource",
  ],
  ['src/app/probe.tsx', 'export const f = (name: string) => import(name)'],
  ['src/app/probe.tsx', 'export const load = require'],
  ['src/app/probe.tsx', "// eslint-disable-next-line\nimport '@/entities/pokeball/infrastructure'"],
  ['src/app/probe.tsx', "/* eslint-disable */\nimport '@/entities/pokeball/infrastructure'"],
  ['src/app/probe.tsx', "export const f = () => module.require('@/_app/di/container')"],
  // 外部ライブラリ
  ['src/entities/pokemon/model/probe.ts', load('react')],
  ['src/entities/pokemon/model/probe.ts', load('lodash')],
  ['src/features/pokeball/model/probe.ts', load('zod')],
  ['src/features/pokeball/model/probe.ts', load('@tanstack/react-query')],
  ['src/app/probe.tsx', load('expo-sqlite')],
  ['src/app/probe.tsx', load('expo-sqlite/kv-store')],
  ['src/entities/pokeball/api/probe.ts', load('expo-sqlite')],
  ['src/features/pokeball/ui/probe.tsx', load('zod')],
  // 書き込みできる port
  ['src/app/probe.tsx', "export type { PokeBallRepository } from '@/entities/pokeball'"],
  ['src/app/probe.tsx', "export type * from '@/entities/pokeball'"],
  ['src/shared/ui/probe.ts', "import type { PokeBallRepository } from '@/entities/pokeball'"],
  // グローバル経由の依存
  ['src/entities/pokeball/model/probe.ts', 'export const now = () => new Date()'],
  ['src/features/pokeball/model/probe.ts', 'export const random = () => Math.random()'],
  ['src/features/pokeball/model/probe.ts', "export const log = () => console.log('x')"],
  ['src/features/pokeball/model/probe.ts', "export const f = () => fetch('https://example.com')"],
  // src の外の層: ウィジェット
  ['widgets/probe.tsx', load('@/entities/pokeball/infrastructure')],
  ['widgets/probe.tsx', load('@/_app/di/container')],
  ['widgets/probe.tsx', load('@/features/register-user')],
  ['widgets/probe.tsx', load('@/shared/ui')],
  ['widgets/probe.tsx', load('@/entities/pokeball')],
  ['widgets/probe.tsx', load('@/shared/config/theme')],
  ['widgets/probe.tsx', load('expo-sqlite')],
  ['widgets/probe.tsx', "/* eslint-disable */\nimport '@/entities/pokeball/infrastructure'"],
  ['src/app/probe.tsx', load('../../widgets/MyWidget')],
  ['src/entities/pokeball/api/probe.ts', load('../../../../widgets/MyWidget')],
  // modules/: shared と slice の infrastructure からだけ使う。modules/ もアプリの層に依存しない
  ['src/app/probe.tsx', load('../../modules/battery/src/BatteryModule')],
  ['src/app/probe.tsx', load('@/modules/battery/src/BatteryModule')],
  ['src/entities/pokemon/api/probe.ts', load('@/modules/battery/src/BatteryModule')],
  ['src/features/pokeball/model/probe.ts', load('@/modules/battery/src/BatteryModule')],
  ['src/entities/pokemon/model/probe.ts', load('../../../../modules/battery/src/BatteryModule')],
  ['modules/battery/src/probe.ts', load('@/shared/api')],
  ['modules/battery/src/probe.ts', load('expo-sqlite')],
  // src の外の層: story と Storybook の設定
  ['stories/settings/stories.tsx', load('@/entities/pokeball/infrastructure')],
  ['stories/settings/stories.tsx', load('@/_app/di/container')],
  ['stories/settings/stories.tsx', load('@/_app/RootLayout')],
  ['stories/settings/stories.tsx', load('../../src/_app/di/container')],
  ['stories/settings/stories.tsx', load('@/entities/pokemon/model/pokemon')],
  ['stories/settings/stories.tsx', load('../../__tests__/integration/support/renderApp')],
  ['stories/settings/stories.tsx', load('../../widgets/MyWidget')],
  ['stories/settings/stories.tsx', load('expo-sqlite')],
  ['stories/settings/stories.tsx', "export type { PokeBallRepository } from '@/entities/pokeball'"],
  ['.storybook/preview.tsx', load('@/entities/pokeball/infrastructure')],
  ['.storybook/preview.tsx', "// eslint-disable-next-line\nimport '@/_app/di/container'"],
]

/** 型の情報を使う検査と、警告で済ませない検査。指定したルールで止まることを確かめる */
const REJECTED_BY_RULE = [
  [
    'src/shared/ui/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  p()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  // mutation の onSettled で invalidate の Promise を返し忘れた形
  [
    'src/shared/ui/probe.ts',
    'export const onSettled = (invalidate: () => Promise<void>) => () => {\n  invalidate()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  [
    'src/shared/ui/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  if (p()) return 1\n  return 0\n}',
    '@typescript-eslint/no-misused-promises',
  ],
  ['src/shared/ui/probe.ts', 'export const value: any = 1', '@typescript-eslint/no-explicit-any'],
  [
    'src/shared/ui/probe.ts',
    '// @ts-ignore\nexport const value: number = "1"',
    '@typescript-eslint/ban-ts-comment',
  ],
  [
    'src/shared/ui/probe.tsx',
    "import { useEffect } from 'react'\n\nexport function useProbe(value: number) {\n  useEffect(() => {\n    console.log(value)\n  }, [])\n}",
    'react-hooks/exhaustive-deps',
  ],
]

const ACCEPTED = [
  // 上の層から下の層の公開 API
  ['src/app/probe.tsx', load('@/features/pokeball')],
  ['src/app/probe.tsx', load('@/entities/pokemon')],
  ['src/app/probe.tsx', load('@/shared/ui')],
  ['src/features/pokeball/api/probe.ts', load('@/entities/pokeball')],
  ['src/features/pokeball/model/probe.ts', "import type { Analytics } from '@/shared/analytics'"],
  ['src/entities/pokemon/api/probe.ts', load('@/shared/ui')],
  ['src/shared/ui/probe.ts', load('@/shared/config')],
  ['src/_app/probe.tsx', load('@/features/register-user')],
  ['src/app/_layout.tsx', "export { default } from '@/_app/RootLayout'"],
  // cross-import(@x): entities の model の型を、名前の slice に再公開する
  [
    'src/entities/pokeball/model/probe.ts',
    "import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'",
  ],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export type { PokemonResource } from '../model/pokemon'",
  ],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "export { type PokemonResource } from '../model/pokemon'",
  ],
  [
    'src/entities/pokemon/@x/pokeball.ts',
    "// 捕獲したポケモンを指す型\nexport type { PokemonResource } from '../model/pokemon'",
  ],
  // 同じ slice の中の相対パスと、segment の向き
  ['src/entities/pokemon/api/probe.ts', load('../model/pokemon')],
  ['src/entities/pokemon/ui/probe.tsx', load('../api/pokemonQueries')],
  ['src/entities/pokemon/infrastructure/probe.ts', load('../model/pokemon')],
  ['src/entities/pokemon/index.ts', "export { usePokemonList } from './api/pokemonQueries'"],
  ['src/entities/pokemon/infrastructure/index.ts', "export * from './pokemonRepository'"],
  ['src/shared/api/endpoints/probe.ts', load('../generated/pokeapi')],
  ['src/shared/api/probe.ts', load('./httpClient')],
  // port の実装は組み立てで使う
  ['src/_app/di/probe.ts', load('@/entities/pokeball/infrastructure')],
  ['src/_app/di/probe.ts', load('@/shared/api')],
  ['src/_app/di/probe.ts', "import type { PokeBallRepository } from '@/entities/pokeball'"],
  // 書き込みできる port は、features の usecase が使う
  [
    'src/features/pokeball/model/probe.ts',
    "import type { PokeBallRepository } from '@/entities/pokeball'",
  ],
  ['src/app/probe.tsx', "import type { PokeBallReader } from '@/entities/pokeball'"],
  // 外部ライブラリ
  ['src/entities/pokemon/model/probe.ts', load('zod')],
  ['src/shared/api/endpoints/probe.ts', load('zod')],
  ['src/entities/pokeball/infrastructure/probe.ts', load('expo-sqlite')],
  // shared は外界との境界なので、保存や通信のライブラリを segment を問わず使える
  ['src/shared/auth/probe.ts', load('expo-sqlite/kv-store')],
  ['src/shared/uuid/probe.ts', load('expo-crypto')],
  ['src/shared/ui/probe.ts', load('zod')],
  ['src/entities/pokemon/api/probe.ts', load('@tanstack/react-query')],
  ['src/_app/probe.tsx', load('expo-splash-screen')],
  // 通信は、model 以外ならどこでも使える(model は port を通す)
  ['src/shared/api/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/entities/pokemon/api/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/app/probe.tsx', "export const f = () => fetch('https://example.com')"],
  ['src/entities/pokemon/api/probe.ts', 'export const now = () => new Date()'],
  // src の外の層
  ['widgets/probe.tsx', load('@/shared/config')],
  ['widgets/probe.tsx', "export type { PokeBallSummary } from '@/entities/pokeball'"],
  ['widgets/probe.tsx', load('expo-widgets')],
  ['src/entities/pokeball/infrastructure/probe.ts', load('../../../../widgets/MyWidget')],
  ['src/shared/device/probe.ts', load('../../../modules/battery/src/BatteryModule')],
  ['src/shared/device/probe.ts', load('@/modules/battery/src/BatteryModule')],
  ['src/entities/pokeball/infrastructure/probe.ts', load('@/modules/battery/src/BatteryModule')],
  ['modules/battery/src/probe.ts', load('expo')],
  ['stories/settings/stories.tsx', load('@/app/(tabs)/settings')],
  ['stories/settings/stories.tsx', load('@/_app/di/DependenciesProvider')],
  ['stories/settings/stories.tsx', load('@/shared/device')],
  ['stories/settings/stories.tsx', load('@/features/pokeball')],
  ['stories/settings/stories.tsx', load('../support/fakes')],
  ['stories/settings/stories.tsx', load('../../__tests__/unit/support/fakes')],
  ['.storybook/main.ts', load('node:url')],
]

/** 公開 API の入口(index.ts)がない slice や segment がないこと */
function missingIndexes() {
  const src = path.join(__dirname, '../../src')
  const missing = []
  const dirs = (dir) =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
      : []
  for (const layer of ['shared', 'entities', 'features']) {
    for (const unit of dirs(path.join(src, layer))) {
      const unitDir = path.join(src, layer, unit.name)
      if (!fs.existsSync(path.join(unitDir, 'index.ts'))) missing.push(`${layer}/${unit.name}`)
      const infra = path.join(unitDir, 'infrastructure')
      if (fs.existsSync(infra) && !fs.existsSync(path.join(infra, 'index.ts'))) {
        missing.push(`${layer}/${unit.name}/infrastructure`)
      }
    }
  }
  return missing
}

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

  it('すべての slice と shared の segment に公開 API(index.ts)がある', () => {
    assert.deepEqual(missingIndexes(), [])
  })
})
