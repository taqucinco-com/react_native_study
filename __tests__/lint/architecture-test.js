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
const TYPE_AWARE = ['src/shared/sample/probe.ts', 'src/shared/sample/probe.tsx']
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

/*
 * 例の名前は架空のもの(アプリの slice の名前を変えても、テストを直さずに済むように)。
 * entities の slice は foo と bar(bar が foo の @x/bar を使う)、features は baz と qux、
 * shared の segment は alpha と beta、ルートは app/sample。ルールが名前を指定しているもの
 * (src/app/_layout.tsx、src/_app/di/、widgets の shared/config と shared/lib、WRITE_ACCESS)だけは
 * その名前を使う。
 */
/**
 * 層の順序は、層ごとの代表(import する側のファイルと、import される公開 API)の組み合わせを
 * すべて試す。上の層から下の層へは通し、下から上は止める。同じ層は shared と _app だけ通す
 * (features と entities はほかの slice を、ルートはほかのルートを使えない)。ルート(pages)は
 * story からだけ使うので、どの層からも止める
 */
const LAYERS = [
  { layer: 'shared', rank: 1, file: 'src/shared/alpha/probe.ts', api: '@/shared/beta' },
  { layer: 'entities', rank: 2, file: 'src/entities/foo/api/probe.ts', api: '@/entities/bar' },
  { layer: 'features', rank: 3, file: 'src/features/baz/model/probe.ts', api: '@/features/qux' },
  { layer: 'pages', rank: 4, file: 'src/app/probe.tsx', api: '@/app/sample' },
  { layer: '_app', rank: 5, file: 'src/_app/probe.tsx', api: '@/_app/sample' },
]
const SAME_LAYER_ALLOWED = ['shared', '_app']
const layerAllowed = (from, to) =>
  to.layer !== 'pages' &&
  (from.rank > to.rank || (from.layer === to.layer && SAME_LAYER_ALLOWED.includes(from.layer)))
const LAYER_ORDER = LAYERS.flatMap((from) =>
  LAYERS.map((to) => ({ example: [from.file, load(to.api)], allowed: layerAllowed(from, to) })),
)
const layerOrder = (allowed) =>
  LAYER_ORDER.filter((c) => c.allowed === allowed).map((c) => c.example)

const X = 'src/entities/foo/@x/bar.ts'
const FETCH = "export const f = () => fetch('https://example.com')"

const REJECTED = [
  // 層の順序(組み合わせは LAYERS から作る)
  ...layerOrder(false),
  // _app を使えるルートは、ルートの _layout.tsx だけ
  ['src/app/sample/_layout.tsx', load('@/_app/sample')],
  // パスの書き方で、層や slice の区切りを越えられない
  ['src/shared/alpha/probe.ts', load('../../entities/foo')],
  ['src/shared/alpha/probe.ts', load('@/shared/../entities/foo')],
  ['src/entities/bar/model/probe.ts', load('../../foo')],
  // cross-import(@x)は、名前の slice からだけ
  ['src/entities/other/model/probe.ts', load('@/entities/foo/@x/bar')],
  ['src/features/baz/model/probe.ts', load('@/entities/foo/@x/bar')],
  ['src/app/probe.tsx', load('@/entities/foo/@x/bar')],
  // @x に書けるのは、同じ slice の model の型の再公開だけ
  [X, "export { fooSchema } from '../model/foo'"],
  [X, "export { fooSchema, type Foo } from '../model/foo'"],
  [X, "export * from '../model/foo'"],
  [X, "export type * from '../model/foo'"],
  [X, 'export type FooId = number'],
  [X, "export const isFoo = (n: string) => n === 'foo'"],
  [X, "import type { Foo } from '../model/foo'\n\nexport type { Foo }"],
  [X, load('../model/foo')],
  [X, "export type { FooDetail } from '../api/fooQueries'"],
  [X, "export type { Beta } from '@/shared/beta'"],
  // @x を置けるのは entities だけ。features どうしは @x でもつながない
  ['src/features/qux/@x/baz.ts', "export type { Qux } from '../model/qux'"],
  ['src/features/baz/model/probe.ts', "import type { Qux } from '@/features/qux/@x/baz'"],
  // 公開 API(index.ts)を通さない import
  ['src/app/probe.tsx', load('@/entities/foo/model/foo')],
  ['src/app/probe.tsx', load('@/shared/alpha/Sample')],
  ['src/features/baz/model/probe.ts', load('@/entities/foo/api/fooQueries')],
  ['src/shared/alpha/probe.ts', load('@/shared/beta/sample')],
  ['src/shared/alpha/probe.ts', load('../beta/sample')],
  // 同じ slice の中は相対パスで。自分の index.ts を通すと循環する
  ['src/entities/foo/api/probe.ts', load('@/entities/foo')],
  ['src/entities/foo/api/probe.ts', load('@/entities/foo/model/foo')],
  ['src/entities/foo/api/probe.ts', load('..')],
  ['src/shared/alpha/probe.ts', load('.')],
  // slice の中の segment の向き
  ['src/entities/foo/model/probe.ts', load('../api/fooQueries')],
  ['src/features/baz/model/probe.ts', load('../ui/BazButton')],
  ['src/entities/foo/index.ts', "export * from './@x/bar'"],
  // command は、_app に置いても純粋に保つ
  ['src/_app/sample/probeCommand.ts', 'export const now = () => Date.now()'],
  ['src/_app/sample/probeCommand.ts', load('@tanstack/react-query')],
  // 実装(.impl)は組み立て(src/_app/di)だけが import する
  ['src/app/probe.tsx', load('@/shared/alpha/sample.impl')],
  ['src/_app/probe.tsx', load('@/shared/alpha/sample.impl')],
  ['src/features/baz/model/probe.ts', load('@/shared/alpha/sample.impl')],
  ['src/shared/beta/probe.ts', load('@/shared/alpha/sample.impl')],
  ['stories/sample/stories.tsx', load('@/shared/alpha/sample.impl')],
  // 同じ slice の中でも、.impl を使えるのはほかの .impl だけ(公開 API や契約から出さない)
  ['src/entities/foo/api/probe.ts', load('./fooRepository.impl')],
  ['src/shared/alpha/index.ts', "export { sample } from './sample.impl'"],
  ['src/shared/alpha/sample.ts', load('./sample.impl')],
  // features は動詞の層なので api segment を持たない(backend とのやり取りは entities の api)
  ['src/features/baz/api/probe.ts', 'export const value = 1'],
  ['src/app/probe.tsx', load('@/features/baz/api/bazMutations')],
  // 層や segment に当てはまらないファイル
  ['src/utils/probe.ts', 'export const value = 1'],
  ['src/shared/probe.ts', 'export const value = 1'],
  ['src/entities/probe.ts', 'export const value = 1'],
  ['src/entities/foo.ts', 'export const value = 1'],
  ['src/entities/foo/probe.ts', 'export const value = 1'],
  ['src/entities/foo/services/probe.ts', 'export const value = 1'],
  ['src/entities/foo/infrastructure/probe.ts', 'export const value = 1'],
  ['src/widgets/probe.ts', 'export const value = 1'],
  ['src/processes/probe.ts', 'export const value = 1'],
  ['src/app/probe.tsx', load('@/utils/probe')],
  // テストなど、src の外のコード
  ['src/shared/alpha/probe.ts', load('../../../__tests__/support/probe')],
  // 生成物の置き場所でも、依存の向きは守る
  ['src/shared/alpha/generated/probe.ts', load('@/entities/foo')],
  // 抜け道になる書き方
  ['src/app/probe.tsx', "export * from '@/entities/foo/model/foo'"],
  ['src/app/probe.tsx', "export type { Foo } from '@/entities/foo/model/foo'"],
  ['src/app/probe.tsx', "export const f = () => import('@/_app/sample')"],
  ['src/app/probe.tsx', "export const f = () => require('@/_app/sample')"],
  ['src/app/probe.tsx', "export type T = import('@/entities/foo/model/foo').Foo"],
  ['src/app/probe.tsx', 'export const f = (name: string) => import(name)'],
  ['src/app/probe.tsx', 'export const load = require'],
  ['src/app/probe.tsx', "// eslint-disable-next-line\nimport '@/_app/sample'"],
  ['src/app/probe.tsx', "/* eslint-disable */\nimport '@/_app/sample'"],
  ['src/app/probe.tsx', "export const f = () => module.require('@/_app/sample')"],
  // 外部ライブラリ
  ['src/entities/foo/model/probe.ts', load('react')],
  ['src/entities/foo/model/probe.ts', load('lodash')],
  ['src/features/baz/model/probe.ts', load('zod')],
  ['src/features/baz/model/probeCommand.ts', load('@tanstack/react-query')],
  ['src/app/probe.tsx', load('expo-sqlite')],
  ['src/app/probe.tsx', load('expo-sqlite/kv-store')],
  ['src/entities/foo/ui/probe.tsx', load('expo-sqlite')],
  ['src/features/baz/ui/probe.tsx', load('zod')],
  // 書き込みできる型(ルールの WRITE_ACCESS が名前を指定している)
  ['src/app/probe.tsx', "export type { PokeBallRepository } from '@/entities/pokeball'"],
  ['src/app/probe.tsx', "export type * from '@/entities/pokeball'"],
  // グローバル経由の依存
  ['src/entities/foo/model/probe.ts', 'export const now = () => new Date()'],
  ['src/features/baz/model/probeCommand.ts', 'export const random = () => Math.random()'],
  ['src/features/baz/model/probeCommand.ts', "export const log = () => console.log('x')"],
  ['src/features/baz/model/probeCommand.ts', FETCH],
  // src の外の層: ウィジェット
  ['widgets/probe.tsx', load('@/entities/foo/api/fooRepository')],
  ['widgets/probe.tsx', load('@/_app/sample')],
  ['widgets/probe.tsx', load('@/features/baz')],
  ['widgets/probe.tsx', load('@/shared/alpha')],
  ['widgets/probe.tsx', load('@/entities/foo')],
  ['widgets/probe.tsx', load('@/shared/config/sample')],
  ['widgets/probe.tsx', load('expo-sqlite')],
  ['widgets/probe.tsx', "/* eslint-disable */\nimport '@/_app/sample'"],
  ['src/app/probe.tsx', load('../../widgets/SampleWidget')],
  ['src/entities/foo/api/probe.ts', load('../../../../widgets/SampleWidget')],
  // modules/: shared と entities の api segment からだけ使う。modules/ もアプリの層に依存しない
  ['src/app/probe.tsx', load('../../modules/sample/src/SampleModule')],
  ['src/app/probe.tsx', load('@/modules/sample/src/SampleModule')],
  ['src/entities/foo/ui/probe.tsx', load('@/modules/sample/src/SampleModule')],
  ['src/features/baz/model/probe.ts', load('@/modules/sample/src/SampleModule')],
  ['src/entities/foo/model/probe.ts', load('../../../../modules/sample/src/SampleModule')],
  ['modules/sample/src/probe.ts', load('@/shared/alpha')],
  ['modules/sample/src/probe.ts', load('expo-sqlite')],
  // src の外の層: story と Storybook の設定。story は偽物から組み立てるので、_app は使わない
  ['stories/sample/stories.tsx', load('@/entities/foo/api/fooRepository')],
  ['stories/sample/stories.tsx', load('@/_app/di/probe')],
  ['stories/sample/stories.tsx', load('@/_app/sample')],
  ['stories/sample/stories.tsx', load('../../src/_app/sample')],
  ['stories/sample/stories.tsx', load('@/entities/foo/model/foo')],
  ['stories/sample/stories.tsx', load('../../__tests__/integration/support/probe')],
  ['stories/sample/stories.tsx', load('../../widgets/SampleWidget')],
  ['stories/sample/stories.tsx', load('expo-sqlite')],
  ['stories/sample/stories.tsx', "export type { PokeBallRepository } from '@/entities/pokeball'"],
  ['.storybook/probe.tsx', load('@/entities/foo/api/fooRepository')],
  ['.storybook/probe.tsx', "// eslint-disable-next-line\nimport '@/_app/sample'"],
]

/** 型の情報を使う検査と、警告で済ませない検査。指定したルールで止まることを確かめる */
const REJECTED_BY_RULE = [
  // オブジェクトの型は type で書く(例外は eslint.config.js の INTERFACE_ALLOWED)
  [
    'src/shared/sample/probe.ts',
    'export interface Probe {\n  value: string\n}',
    '@typescript-eslint/consistent-type-definitions',
  ],
  [
    'src/shared/sample/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  p()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  // mutation の onSettled で invalidate の Promise を返し忘れた形
  [
    'src/shared/sample/probe.ts',
    'export const onSettled = (invalidate: () => Promise<void>) => () => {\n  invalidate()\n}',
    '@typescript-eslint/no-floating-promises',
  ],
  [
    'src/shared/sample/probe.ts',
    'export const f = (p: () => Promise<void>) => {\n  if (p()) return 1\n  return 0\n}',
    '@typescript-eslint/no-misused-promises',
  ],
  [
    'src/shared/sample/probe.ts',
    'export const value: any = 1',
    '@typescript-eslint/no-explicit-any',
  ],
  [
    'src/shared/sample/probe.ts',
    '// @ts-ignore\nexport const value: number = "1"',
    '@typescript-eslint/ban-ts-comment',
  ],
  [
    'src/shared/sample/probe.tsx',
    "import { useEffect } from 'react'\n\nexport function useProbe(value: number) {\n  useEffect(() => {\n    console.log(value)\n  }, [])\n}",
    'react-hooks/exhaustive-deps',
  ],
]

const ACCEPTED = [
  // 層の順序(組み合わせは LAYERS から作る)
  ...layerOrder(true),
  // ルートの _layout.tsx は、アプリのエントリーとして _app を使える
  ['src/app/_layout.tsx', "export { default } from '@/_app/sample'"],
  // cross-import(@x): entities の model の型を、名前の slice に再公開する
  ['src/entities/bar/model/probe.ts', "import type { Foo } from '@/entities/foo/@x/bar'"],
  [X, "export type { Foo } from '../model/foo'"],
  [X, "export { type Foo } from '../model/foo'"],
  [X, "// bar が foo を指すための型\nexport type { Foo } from '../model/foo'"],
  // 同じ slice の中の相対パスと、segment の向き
  ['src/entities/foo/api/probe.ts', load('../model/foo')],
  ['src/entities/foo/ui/probe.tsx', load('../api/fooQueries')],
  ['src/entities/foo/index.ts', "export { useFoo } from './api/fooQueries'"],
  ['src/shared/alpha/sub/probe.ts', load('../generated/alpha')],
  ['src/shared/alpha/probe.ts', load('./sample')],
  // 組み立ては、すべての層の公開 API を使える
  ['src/_app/di/probe.ts', load('@/entities/foo')],
  ['src/_app/di/probe.ts', load('@/shared/alpha')],
  ['src/_app/di/probe.ts', "import type { PokeBallRepository } from '@/entities/pokeball'"],
  // 書き込みできる型は、features の command が使う
  [
    'src/features/baz/model/probe.ts',
    "import type { PokeBallRepository } from '@/entities/pokeball'",
  ],
  ['src/app/probe.tsx', "import type { PokeBallReader } from '@/entities/pokeball'"],
  // 外部ライブラリ
  ['src/entities/foo/model/probe.ts', load('zod')],
  ['src/entities/foo/api/probe.ts', load('expo-sqlite')],
  // shared は外界との境界なので、保存や通信のライブラリを segment を問わず使える
  ['src/shared/alpha/probe.ts', load('expo-sqlite/kv-store')],
  ['src/shared/beta/probe.ts', load('expo-crypto')],
  ['src/shared/beta/probe.ts', load('zod')],
  ['src/entities/foo/api/probe.ts', load('@tanstack/react-query')],
  ['src/_app/probe.tsx', load('expo-splash-screen')],
  // 実装(.impl)は、組み立てが公開 API を通さず直接 import する
  ['src/_app/di/probe.ts', load('@/shared/alpha/sample.impl')],
  ['src/_app/di/probe.ts', load('@/entities/foo/api/fooRepository.impl')],
  // .impl どうしと、.impl から契約への import
  ['src/shared/alpha/probe.impl.ts', load('./sample.impl')],
  ['src/shared/alpha/sample.impl.ts', load('./sample')],
  // ウィジェットの表示は、アプリ全体の仕組み(_app)からも更新できる
  ['src/_app/sample/probe.ts', load('../../../widgets/SampleWidget')],
  ['src/_app/sample/probe.ts', load('expo')],
  // features の model のうち command 以外(mutation、受け口)は、React と TanStack Query を使える
  ['src/features/baz/model/probe.ts', load('@tanstack/react-query')],
  ['src/features/baz/model/probe.ts', "export const log = () => console.error('x')"],
  // 通信は、model 以外ならどこでも使える(model は引数で受け取る)
  ['src/shared/alpha/probe.ts', FETCH],
  ['src/entities/foo/api/probe.ts', FETCH],
  ['src/app/probe.tsx', FETCH],
  ['src/entities/foo/api/probe.ts', 'export const now = () => new Date()'],
  // コードの隣の単体テスト(<対象>.test.ts)は、層のルールと純粋さのルールの対象外
  ['src/entities/foo/model/probe.test.ts', load('@testing-library/react-native')],
  ['src/entities/foo/model/probe.test.ts', 'export const now = () => new Date()'],
  ['src/features/baz/model/probe.test.tsx', load('@/entities/bar/api/barQueries')],
  ['src/shared/alpha/probe.test.ts', load('../../../__tests__/support/probe')],
  // src の外の層
  ['widgets/probe.tsx', load('@/shared/config')],
  ['widgets/probe.tsx', "export type { Foo } from '@/entities/foo'"],
  ['widgets/probe.tsx', load('expo-widgets')],
  ['src/entities/foo/ui/probe.tsx', load('../../../../widgets/SampleWidget')],
  ['src/shared/alpha/probe.ts', load('../../../modules/sample/src/SampleModule')],
  ['src/shared/alpha/probe.ts', load('@/modules/sample/src/SampleModule')],
  ['src/entities/foo/api/probe.ts', load('@/modules/sample/src/SampleModule')],
  ['modules/sample/src/probe.ts', load('expo')],
  ['stories/sample/stories.tsx', load('@/app/sample')],
  ['stories/sample/stories.tsx', load('@/shared/alpha')],
  ['stories/sample/stories.tsx', load('@/features/baz')],
  ['stories/sample/stories.tsx', load('../support/probe')],
  ['stories/sample/stories.tsx', load('../../__tests__/support/probe')],
  ['.storybook/probe.ts', load('node:url')],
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

  it('生成物(generated/)では interface を使ってよい', async () => {
    const [result] = await eslint.lintText('export interface Probe {\n  value: string\n}\n', {
      filePath: 'src/shared/alpha/generated/probe.ts',
    })
    const matched = result.messages.filter(
      (m) => m.ruleId === '@typescript-eslint/consistent-type-definitions',
    )
    assert.deepEqual(matched, [])
  })

  it('組み立てが entities と shared から値として import するものは、すべて実装(.impl)のファイルから', () => {
    const container = fs.readFileSync(
      path.join(__dirname, '../../src/_app/di/container.ts'),
      'utf8',
    )
    const notImpl = []
    for (const [, typeOnly, names, specifier] of container.matchAll(
      /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+'(@\/(?:shared|entities)\/[^']+)'/gm,
    )) {
      const values = names.split(',').filter((n) => n.trim() && !n.trim().startsWith('type '))
      if (!typeOnly && values.length > 0 && !/\.impl$/.test(specifier)) notImpl.push(specifier)
    }
    assert.deepEqual(notImpl, [])
  })

  it('すべての slice と shared の segment に公開 API(index.ts)がある', () => {
    assert.deepEqual(missingIndexes(), [])
  })
})
