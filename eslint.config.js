// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

const SOURCE = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

/** eslint-disable などのコメントでルールを外せないようにするフォルダ */
const LAYERED = '{src,modules,widgets,stories,.storybook}'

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

  // 設計の依存ルール(eslint-rules/architecture.js)は、FSD への移行のあいだ外している。
  // 移行を終えたら、FSD 用に書き直して戻す
  {
    files: [`${LAYERED}/**/*.${SOURCE}`],
    // eslint-disable などのコメントでは外せないようにする
    linterOptions: { noInlineConfig: true },
  },
])
