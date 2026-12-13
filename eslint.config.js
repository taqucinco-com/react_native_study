// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

const architecture = require('./eslint-rules/architecture')

const SOURCE = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

/** アーキテクチャのルールを適用するフォルダ。層は eslint-rules/architecture.js の describe */
const ARCHITECTURE_TARGETS = '{src,modules,widgets,stories,.storybook}'

/**
 * 純粋に保つコード。entities の model(業務ルール)と、command(`<名前>Command.ts`。features の model と _app)。
 * features の model のほかのファイル(mutation、受け口)は、React と TanStack Query を使う
 */
const PURE = [
  `src/entities/*/model/**/*.${SOURCE}`,
  `src/features/*/model/**/*Command.{ts,tsx}`,
  `src/_app/**/*Command.{ts,tsx}`,
]

/**
 * interface を使ってよいファイル。オブジェクトの型は type で書く(style.md)が、ライブラリの型を
 * 宣言の結合で拡張するときなど、interface が必要な場合だけここに足し、理由をコメントで書く。
 * src/ では eslint-disable のコメントが効かないので、例外はこの一覧で管理する(README の「TIPS」)
 */
const INTERFACE_ALLOWED = [
  // 例: 'src/shared/lib/someLibrary.d.ts', // ○○の型を宣言の結合で拡張するため
]

/** 指定したフォルダで、グローバル経由の依存を禁止する */
const restrictGlobals = (files, names, message) => ({
  files,
  rules: { 'no-restricted-globals': ['error', ...names.map((name) => ({ name, message }))] },
})

const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'globalThis', 'window', 'global']

module.exports = defineConfig([
  expoConfig,
  // 書式の違いも lint のエラーにする。書式の設定は .prettierrc.json
  eslintPluginPrettierRecommended,
  {
    ignores: [
      'dist/*',
      'storybook-static/*',
      'playwright-report/*',
      'test-results/*',
      'coverage/*',
      'e2e-artifacts/*',
      'android/*',
      'ios/*',
      // Claude Code の worktree(別のチェックアウト)
      '.claude/worktrees/*',
    ],
  },
  // Node で動かす CommonJS のスクリプト
  {
    files: ['eslint.config.js', '{eslint-rules,scripts,__tests__/lint,__tests__/vrt}/**/*.js'],
    languageOptions: { globals: { __dirname: 'readonly', __filename: 'readonly' } },
  },
  // 生成物は書式を問わない。アーキテクチャのルールは外さない
  { files: [`src/**/generated/**/*.${SOURCE}`], rules: { 'prettier/prettier': 'off' } },
  // 修正の漏れを警告で済ませない(CI は --max-warnings 0 でも止める)
  { rules: { 'react-hooks/exhaustive-deps': 'error' } },

  // 型の情報を使う検査。Promise の扱い漏れ(onSettled で invalidate の Promise を返し忘れるなど)と、
  // 型エラーの黙殺を止める
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  // オブジェクトの型は type で書く。生成物(openapi-typescript の出力)は手で直さないので外す
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [`src/**/generated/**/*.${SOURCE}`, ...INTERFACE_ALLOWED],
    rules: { '@typescript-eslint/consistent-type-definitions': ['error', 'type'] },
  },

  // ここから下はアーキテクチャ(FSD)のガードレール。__tests__/lint/ が効いていることを確かめる
  {
    files: [`${ARCHITECTURE_TARGETS}/**/*.${SOURCE}`],
    // eslint-disable などのコメントでは外せないようにする
    linterOptions: { noInlineConfig: true },
    plugins: { local: { rules: { architecture } } },
    // 依存の向き: _app → app(pages)→ features → entities → shared
    rules: { 'local/architecture': 'error' },
  },
  // 業務ルールと command は純粋なコード。通信や時刻などの実行環境には、引数で受け取った依存を通して触れる
  restrictGlobals(
    PURE,
    [...NETWORK, 'console', 'crypto', 'Date', 'setTimeout', 'setInterval'],
    '実行環境に依存する処理は、引数で受け取る(DI)。',
  ),
  {
    files: PURE,
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: '乱数は、引数で受け取る(DI)。' },
      ],
    },
  },
  // 単体テストはコードの隣に置く(<対象>.test.ts)。テストは slice の内部や jest を直接使うので、
  // 層のルールと純粋さのルールから外す(architecture.md の「対象」)。型の検査と書式は外さない
  {
    files: [`src/**/*.test.{ts,tsx}`],
    rules: {
      'local/architecture': 'off',
      'no-restricted-globals': 'off',
      'no-restricted-properties': 'off',
    },
  },
])
