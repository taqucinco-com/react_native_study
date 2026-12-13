// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

const architecture = require('./eslint-rules/architecture')

const SOURCE = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

/** アーキテクチャのルールを適用するフォルダ。層は eslint-rules/architecture.js の describe */
const LAYERED = '{src,modules,widgets,stories,.storybook}'

/** port の実装(infrastructure の segment)。外部とのやり取りは、ここだけで行う */
const INFRASTRUCTURE = `src/**/infrastructure/**/*.${SOURCE}`

/** 業務ルールと手順(slice の model の segment)。実行環境に依存しない */
const MODEL = `src/{entities,features}/*/model/**/*.${SOURCE}`

/** 指定したフォルダで、グローバル経由の依存を禁止する */
const restrictGlobals = (files, ignores, names, message) => ({
  files,
  ignores,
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

  // ここから下はアーキテクチャ(FSD)のガードレール。__tests__/lint/ が効いていることを確かめる
  {
    files: [`${LAYERED}/**/*.${SOURCE}`],
    // eslint-disable などのコメントでは外せないようにする
    linterOptions: { noInlineConfig: true },
    plugins: { local: { rules: { architecture } } },
    // 依存の向き: _app → app(pages)→ features → entities → shared
    rules: { 'local/architecture': 'error' },
  },
  restrictGlobals(
    [`${LAYERED}/**/*.${SOURCE}`],
    [INFRASTRUCTURE, MODEL],
    NETWORK,
    '通信は infrastructure の segment に置き、port を通して使う。',
  ),
  restrictGlobals(
    [MODEL],
    [],
    [...NETWORK, 'console', 'crypto', 'Date', 'setTimeout', 'setInterval'],
    '実行環境に依存する処理は port を通す。',
  ),
  {
    files: [MODEL],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: '乱数は port を通す。' },
      ],
    },
  },
])
