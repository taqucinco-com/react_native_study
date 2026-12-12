#!/usr/bin/env node
/**
 * Claude Code の PreToolUse hook。`gh pr create` の前にカバレッジを比べ、
 * 著しく下がっていれば利用者と Claude に警告する。PR の作成は止めない。
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')

const { compareCoverage, WARN_DROP_POINTS } = require('./coverage')

const warn = (message) => {
  process.stdout.write(
    JSON.stringify({
      systemMessage: message,
      hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: message },
    }),
  )
}

const input = JSON.parse(fs.readFileSync(0, 'utf8'))
const command = input.tool_input?.command ?? ''

// settings.json の `if` は、解析できないコマンドも通すので、ここでも確かめる
const created = /(?:^|[;&|(\n])\s*gh\s+pr\s+create(?![\w-])([^;&|\n]*)/.exec(command)
if (created) {
  try {
    const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd: input.cwd,
      encoding: 'utf8',
    }).trim()
    const base = /(?:^|\s)(?:--base|-B)[=\s]+["']?([\w./-]+)/.exec(created[1])?.[1]
    const { markdown, drops, baseError } = compareCoverage({
      root,
      baseRef: base && `origin/${base}`,
    })
    if (baseError) {
      warn(`カバレッジを比較できませんでした(base の計測に失敗)。\n${baseError.slice(-2000)}`)
    } else if (drops.length > 0) {
      warn(`カバレッジが ${WARN_DROP_POINTS} ポイント以上下がっています。\n\n${markdown}`)
    }
  } catch (error) {
    warn(
      `カバレッジを計測できませんでした。\n${String(error.stderr || error.message).slice(-2000)}`,
    )
  }
}
