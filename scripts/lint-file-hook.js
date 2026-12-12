#!/usr/bin/env node
/**
 * Claude Code の PostToolUse hook(Edit と Write)。編集したファイルだけに ESLint をかけ、
 * エラーがあれば Claude に返す。編集は済んでいるので、取り消しはしない。
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const input = JSON.parse(fs.readFileSync(0, 'utf8'))
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd
const file = input.tool_input?.file_path ?? ''
const relative = path.relative(root, path.resolve(root, file))

// settings.json の `if` は規則を1つしか書けないので、対象の拡張子と場所はここで絞る
const target =
  /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/.test(file) &&
  !relative.startsWith('..') &&
  !relative.split(path.sep).includes('node_modules') &&
  fs.existsSync(file)

if (target) {
  // eslint は exports で bin を公開していないので、require.resolve ではなくパスで指す
  const eslint = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js')
  try {
    execFileSync(process.execPath, [eslint, '--quiet', '--no-warn-ignored', file], {
      cwd: root,
      encoding: 'utf8',
    })
  } catch (error) {
    const output = `${error.stdout || ''}${error.stderr || ''}`.trim() || error.message
    // 終了コード 1 は lint のエラー。それ以外は設定や環境の問題なので、Claude ではなく利用者に知らせる
    process.stdout.write(
      JSON.stringify(
        error.status === 1
          ? {
              decision: 'block',
              reason: `ESLint のエラーがあります(${relative})。直してから続けてください。書式だけなら \`npx prettier --write ${relative}\` で直せます。\n${output.slice(-4000)}`,
            }
          : {
              systemMessage: `ESLint を実行できませんでした(${relative})。\n${output.slice(-2000)}`,
            },
      ),
    )
  }
}
