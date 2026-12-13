/**
 * FSD(Feature-Sliced Design)の依存を検査するローカルルール。
 *
 * 禁止する相手を並べるのではなく、許可した相手だけを通す。表にないフォルダやライブラリが
 * 増えたときに、黙って通らないようにするため。
 * 規則の説明は `.claude/rules/architecture.md` の「依存のルール」、仕組みは `.claude/rules/guardrail.md`。
 */
const path = require('node:path')

const ROOT = path.resolve(__dirname, '..')

/** 層の順序。数が大きい層は、小さい層だけを import できる */
const RANK = { shared: 1, entities: 2, features: 3, pages: 4, _app: 5 }

/** slice を持つ層 */
const SLICED = ['entities', 'features']

/**
 * slice の中の segment と、同じ slice の中で import してよい segment。
 * model は業務ルールと手順だけを持つ純粋なコード。infrastructure は port の実装で、組み立てだけが使う。
 */
const SEGMENTS = {
  model: ['model', 'lib', 'config'],
  api: ['model', 'api', 'lib', 'config'],
  ui: ['model', 'api', 'ui', 'lib', 'config'],
  lib: ['lib', 'config'],
  config: ['config'],
  infrastructure: ['model', 'infrastructure', 'lib', 'config'],
  '@x': ['model'],
}

/**
 * cross-import(@x)を置ける層。FSD の公式も entities に限り、最後の手段としている。
 * features どうしの依存は、@x ではなく、下の層に移すか、slice を統合して解く。
 */
const CROSS_IMPORT_LAYERS = ['entities']

/** 外部とのやり取りに使うライブラリ。shared(外界との境界)と slice の infrastructure の segment(と下の例外)だけが使う */
const INFRASTRUCTURE_PACKAGES = ['expo-sqlite', 'expo-crypto', 'zod']

/** INFRASTRUCTURE_PACKAGES の例外。architecture.md の「Domain の定義」で zod を認めている */
const PACKAGE_EXCEPTIONS = [
  { where: (u) => u.layer === 'entities' && u.segment === 'model', packages: ['zod'] },
]

/** 書き込みができる port(公開 API と名前)。使えるのは features(usecase)と _app(組み立て)だけ */
const WRITE_PORTS = { 'src/entities/pokeball': ['PokeBallRepository'] }
const WRITE_PORT_USERS = ['features', '_app']

/** 組み立てを使ってよいのは、ルートの layout だけ */
const ROOT_LAYOUT = 'src/app/_layout.tsx'

/** port の実装(infrastructure の入口)を import してよい場所 */
const COMPOSITION = 'src/_app/di/'

/** story が使ってよい _app のモジュール。本物を組み立てる container は web のビルドに失敗する */
const STORIES_APP = ['src/_app/di/DependenciesProvider', 'src/_app/di/types']

const toPosix = (file) => file.split(path.sep).join('/')

/** 拡張子と、末尾の /index を外したモジュールのパス */
const moduleOf = (file) => file.replace(/\.(d\.ts|ts|tsx|js|jsx)$/, '').replace(/\/index$/, '')

/**
 * プロジェクトのルートからの相対パス(拡張子なし)を、層と slice に分ける。どの層でもなければ null。
 * unit は公開 API の単位(slice か、shared の segment)。segment は unit の中の最初のフォルダ。
 */
function describe(file) {
  const parts = moduleOf(file).split('/')
  const [top, first, second, third] = parts
  if (top === 'assets') return { layer: 'assets' }
  if (top === 'widgets') return { layer: 'widgets' }
  if (top === 'modules') return { layer: 'modules' }
  if (top === 'stories' || top === '.storybook') return { layer: 'stories' }
  // テストの偽物。lint の対象ではなく、stories から使われる側としてだけ現れる
  if (top === '__tests__' && first === 'unit' && second === 'support')
    return { layer: 'testSupport' }
  if (top !== 'src') return null
  if (first === '_app' && second) return { layer: '_app' }
  if (first === 'app' && second) return { layer: 'pages' }
  if (first === 'shared' || SLICED.includes(first)) {
    if (!second) return null
    const unit = `${first}/${second}`
    if (SLICED.includes(first)) {
      if (third === undefined) return { layer: first, unit, slice: second, entry: 'public' }
      if (!Object.hasOwn(SEGMENTS, third)) return null
      if (third === '@x' && !CROSS_IMPORT_LAYERS.includes(first)) return null
      const entry = parts.length === 4 && third === 'infrastructure' ? 'infrastructure' : null
      return { layer: first, unit, slice: second, segment: third, entry, rest: parts.slice(4) }
    }
    if (third === undefined) return { layer: 'shared', unit, entry: 'public' }
    // shared は外界との境界そのものなので、実装も segment の直下に置く。infrastructure/ は作らない
    if (third === 'infrastructure') return null
    return { layer: 'shared', unit, segment: third, entry: null }
  }
  return null
}

/** import の指定を、プロジェクト内のパスにする。外部ライブラリは null */
function resolveLocal(specifier, file) {
  // src の外を指す別名(tsconfig.json の paths)。@/ より先に読み替える
  if (specifier.startsWith('@/assets/') || specifier.startsWith('@/modules/')) {
    return path.posix.normalize(specifier.slice(2))
  }
  if (specifier.startsWith('@/')) return path.posix.normalize(`src/${specifier.slice(2)}`)
  if (specifier.startsWith('.')) return path.posix.join(path.posix.dirname(file), specifier)
  if (specifier.startsWith('/')) return toPosix(path.relative(ROOT, specifier))
  return null
}

const isTypeOnly = (node) => {
  if (node.type === 'TSImportType') return true
  if (node.importKind === 'type' || node.exportKind === 'type') return true
  const specifiers = node.specifiers ?? []
  return (
    specifiers.length > 0 &&
    specifiers.every((s) => s.importKind === 'type' || s.exportKind === 'type')
  )
}

/** 名前を指定していない読み込み(`*`、動的 import など)は、すべて使えるものとして扱う */
const importedNames = (node) => {
  if (node.type !== 'ImportDeclaration' && node.type !== 'ExportNamedDeclaration') return null
  if (node.specifiers.some((s) => s.type === 'ImportNamespaceSpecifier')) return null
  return node.specifiers.map((s) => {
    const name = s.imported ?? s.local
    return name?.name ?? name?.value
  })
}

/** 外部ライブラリの扱い。'none' は使えない、'ui' は INFRASTRUCTURE_PACKAGES 以外、'any' はすべて */
function packagePolicy(from) {
  if (from.layer === '_app' || from.layer === 'shared') return 'any'
  if (from.segment === 'infrastructure') return 'any'
  if (SLICED.includes(from.layer) && from.segment === 'model') return 'none'
  return 'ui'
}

const allowedPackage = (from, specifier) =>
  PACKAGE_EXCEPTIONS.some(
    ({ where, packages }) =>
      where(from) && packages.some((n) => specifier === n || specifier.startsWith(`${n}/`)),
  )

module.exports = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      unknownLayer:
        'どの層にも属さないファイルです。FSD の層(_app、app、features、entities、shared)と segment に置いてください。',
      layer: '{{from}} は {{to}} に依存できません(上の層から下の層へだけ): {{specifier}}',
      crossSlice:
        '同じ層のほかの slice は import できません。ID で参照するか、@x(cross-import)を使ってください: {{specifier}}',
      crossImport: '@x/{{name}} は、{{layer}}/{{name}} からだけ使えます: {{specifier}}',
      crossImportContent:
        "@x に書けるのは、同じ slice の model の型の再公開(export type { X } from '../model/x')だけです。定義は model に置き、値が要るなら slice の境界を見直してください。",
      publicApi:
        'slice(shared は segment)の外からは公開 API(index.ts)だけを import してください。内部のファイルを直接指定しています: {{specifier}}',
      selfAlias:
        '同じ slice の中は相対パスで import してください(@/ や自分の index.ts を通すと循環します): {{specifier}}',
      segment: '{{segment}} は、同じ slice の {{target}} に依存できません: {{specifier}}',
      infrastructure:
        'port の実装(infrastructure)は、組み立て(src/_app/di)だけが import できます: {{specifier}}',
      typeOnly: '{{from}} は {{to}} の型だけを import できます(import type): {{specifier}}',
      package:
        'model は外部ライブラリを使えません。port の向こう側(infrastructure)に置いてください: {{specifier}}',
      infrastructurePackage:
        '{{specifier}} は infrastructure の segment だけが使います。port を通してください。',
      writePort:
        '{{from}} は書き込みできる port を使えません。features の usecase を通してください: {{name}}',
      except: '{{from}} は {{specifier}} を使えません。',
      dynamic: '依存を検査できないので、import と require の指定は文字列で直接書いてください。',
    },
  },

  create(context) {
    const file = toPosix(path.relative(ROOT, context.filename))
    const from = describe(file)
    // 公開 API の入口に当たるパスは、index.ts でなければならない(src/entities/pokemon.ts などを防ぐ)
    const misplacedEntry = from?.entry && !/\/index\.[jt]sx?$/.test(file)
    if (!from || misplacedEntry || from.layer === 'assets' || from.layer === 'testSupport') {
      return { Program: (node) => context.report({ node, messageId: 'unknownLayer' }) }
    }
    // ルートの layout は、アプリのエントリーとして _app を使える
    const fromRank = file === ROOT_LAYOUT ? RANK._app : RANK[from.layer]

    function checkPackage(specifier, report) {
      const policy = packagePolicy(from)
      if (policy === 'any' || allowedPackage(from, specifier)) return
      if (policy === 'none') return report('package')
      if (INFRASTRUCTURE_PACKAGES.some((n) => specifier === n || specifier.startsWith(`${n}/`))) {
        report('infrastructurePackage')
      }
    }

    /** src の FSD の層どうし */
    function checkLayers(node, local, to, report) {
      const toRank = RANK[to.layer]
      if (from.unit && from.unit === to.unit) {
        // 同じ slice(shared は同じ segment)の中
        if (!report.relative || to.entry === 'public') return report('selfAlias')
        if (SLICED.includes(from.layer)) {
          if (to.segment === '@x') return report('segment', { segment: from.segment, target: '@x' })
          const allowed = from.segment ? SEGMENTS[from.segment] : Object.keys(SEGMENTS)
          const target = to.segment
          if (!allowed.includes(target) || (!from.segment && target === 'infrastructure')) {
            report('segment', { segment: from.segment ?? 'index.ts', target })
          }
        } else if (to.segment === 'infrastructure' && from.segment !== 'infrastructure') {
          report('segment', { segment: from.segment ?? 'index.ts', target: 'infrastructure' })
        }
        return
      }

      if (from.layer === to.layer && SLICED.includes(from.layer)) {
        // 同じ層のほかの slice は、相手の @x/<自分の slice> だけ
        if (to.segment === '@x') {
          const name = to.rest?.[0]
          if (name !== from.slice || to.rest.length !== 1) {
            report('crossImport', { name, layer: to.layer })
          }
          return
        }
        return report('crossSlice')
      }
      if (from.layer === to.layer && from.layer === 'pages')
        return report('layer', { to: to.layer })
      if (from.layer !== to.layer && !(toRank < fromRank)) {
        return report('layer', { to: to.layer })
      }

      // ほかの unit からは、公開 API(index.ts)か、組み立て用の infrastructure の入口だけ
      if (to.layer === 'shared' || SLICED.includes(to.layer)) {
        if (to.segment === '@x')
          return report('crossImport', { name: to.rest?.[0], layer: to.layer })
        if (!to.entry) return report('publicApi')
        if (to.entry === 'infrastructure' && !file.startsWith(COMPOSITION)) {
          return report('infrastructure')
        }
      }

      // 書き込みできる port
      const names = WRITE_PORTS[moduleOf(local)]
      if (names && !WRITE_PORT_USERS.includes(from.layer)) {
        const imported = importedNames(node)
        for (const name of names.filter((n) => !imported || imported.includes(n))) {
          report('writePort', { name })
        }
      }
    }

    function check(node, source) {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        context.report({ node, messageId: 'dynamic' })
        return
      }
      const specifier = source.value
      const report = (messageId, data) =>
        context.report({ node: source, messageId, data: { from: from.layer, specifier, ...data } })
      report.relative = specifier.startsWith('.')

      const local = resolveLocal(specifier, file)
      if (local === null) return checkPackage(specifier, report)

      const to = describe(local)
      if (!to) return report('layer', { to: local })

      // src の外の層
      if (from.layer === 'widgets') {
        if (['widgets', 'assets'].includes(to.layer)) return
        if (['shared/config', 'shared/lib'].includes(to.unit) && to.entry === 'public') return
        if (to.layer === 'entities' && to.entry === 'public') {
          if (!isTypeOnly(node)) report('typeOnly', { to: to.layer })
          return
        }
        return report('layer', { to: to.unit ?? to.layer })
      }
      if (from.layer === 'modules') {
        if (to.layer !== 'modules') report('layer', { to: to.layer })
        return
      }
      if (to.layer === 'widgets' || to.layer === 'modules') {
        // ウィジェットの表示とネイティブのモジュールは、port の実装から使う。
        // ネイティブのモジュールは端末の機能そのものなので、shared(外界との境界)からも使える
        const byShared = to.layer === 'modules' && from.layer === 'shared'
        if (from.segment !== 'infrastructure' && !byShared) report('layer', { to: to.layer })
        return
      }
      if (to.layer === 'assets') {
        if (from.segment === 'model') report('layer', { to: to.layer })
        return
      }
      if (to.layer === 'testSupport' || to.layer === 'stories') {
        if (from.layer !== 'stories') report('layer', { to: to.layer })
        return
      }

      if (from.layer === 'stories') {
        if (to.layer === '_app') {
          if (!STORIES_APP.includes(moduleOf(local))) report('except')
          return
        }
        if (to.layer === 'pages') return
        if (to.segment === '@x' || !to.entry) return report('publicApi')
        if (to.entry === 'infrastructure') return report('infrastructure')
        const names = WRITE_PORTS[moduleOf(local)]
        if (names) {
          const imported = importedNames(node)
          for (const name of names.filter((n) => !imported || imported.includes(n))) {
            report('writePort', { name })
          }
        }
        return
      }

      if (to.layer === '_app') {
        if (from.layer !== '_app' && file !== ROOT_LAYOUT) report('layer', { to: to.layer })
        return
      }
      if (to.layer === 'pages') {
        // ルートは story からだけ使う。ほかのルートや下の層からは import しない
        return report('layer', { to: to.layer })
      }
      checkLayers(node, local, to, report)
    }

    /**
     * @x は、ほかの entities に向けた例外の入口。型だけを渡し、実行時の依存と定義を持ち込ませない。
     * 書けるのは `export type { X } from '../model/x'`(`export { type X }` も可)だけ。
     */
    function checkCrossImportFile(program) {
      for (const statement of program.body) {
        const source = statement.type === 'ExportNamedDeclaration' ? statement.source : null
        const target = source && describe(resolveLocal(String(source.value), file) ?? '')
        const ok =
          source &&
          isTypeOnly(statement) &&
          target?.unit === from.unit &&
          target?.segment === 'model'
        if (!ok) context.report({ node: statement, messageId: 'crossImportContent' })
      }
    }

    return {
      ...(from.segment === '@x' ? { Program: checkCrossImportFile } : {}),
      ImportDeclaration: (node) => check(node, node.source),
      ExportAllDeclaration: (node) => check(node, node.source),
      ExportNamedDeclaration: (node) => {
        if (node.source) check(node, node.source)
      },
      ImportExpression: (node) => check(node, node.source),
      TSImportType: (node) => check(node, node.source ?? node.argument?.literal ?? node.argument),
      TSExternalModuleReference: (node) => check(node, node.expression),
      // require は直接呼ぶ形だけを認める。別名に入れると、依存を検査できない
      Identifier: (node) => {
        if (node.name !== 'require') return
        const { parent } = node
        if (parent.type === 'CallExpression' && parent.callee === node) {
          check(parent, parent.arguments[0])
        } else if (!(parent.type === 'Property' && parent.key === node)) {
          const isOtherProperty =
            parent.type === 'MemberExpression' &&
            parent.property === node &&
            parent.object.name !== 'module'
          if (!isOtherProperty) context.report({ node, messageId: 'dynamic' })
        }
      },
    }
  },
}

module.exports.describe = describe
module.exports.SEGMENTS = SEGMENTS
