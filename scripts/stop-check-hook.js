#!/usr/bin/env node
/**
 * Claude Code の Stop hook。作業ツリーに変更があるときだけ、lint、型チェック、
 * アーキテクチャのテストを実行し、失敗したら Claude に直させる(止めさせない)。
 * jest は 10〜25 秒かかり、ターンの終わりごとには重いので含めない(CI と、終える前の手順で実行する)。
 */
const { execFileSync, spawn } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const CHECKS = [
  { name: 'npm run lint', command: 'npm', args: ['run', 'lint'] },
  { name: 'npx tsc --noEmit', command: 'npx', args: ['tsc', '--noEmit'] },
  { name: 'npm run test:architecture', command: 'npm', args: ['run', 'test:architecture'] },
]

const input = JSON.parse(fs.readFileSync(0, 'utf8'))
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })

/** 変更の内容(追跡中の差分と、追跡していないファイルの中身)の指紋。変更がなければ null */
const fingerprint = () => {
  if (git('status', '--porcelain').trim() === '') return null
  const hash = crypto.createHash('sha256').update(git('diff', 'HEAD', '--binary'))
  for (const file of git('ls-files', '--others', '--exclude-standard', '-z').split('\0')) {
    if (file && fs.statSync(path.join(root, file), { throwIfNoEntry: false })?.isFile()) {
      hash.update(file).update(fs.readFileSync(path.join(root, file)))
    }
  }
  return hash.digest('hex')
}

const run = ({ name, command, args }) =>
  new Promise((resolve) => {
    // Windows の npx と npm は .cmd なので、シェルを通す
    const child = spawn(command, args, { cwd: root, shell: process.platform === 'win32' })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', (error) => resolve({ name, ok: false, output: error.message }))
    child.on('close', (code) => resolve({ name, ok: code === 0, output }))
  })

const main = async () => {
  const current = fingerprint()
  if (current === null) return

  // 前回すべて通った変更と同じなら、質問に答えただけのターンなので測り直さない
  const cache = path.join(root, 'node_modules', '.cache', 'stop-check-hook')
  if (fs.existsSync(cache) && fs.readFileSync(cache, 'utf8') === current) return

  // expo-env.d.ts は .gitignore 対象で、expo start のときに生成される。ないときは ci.yml と同じものを作る
  const env = path.join(root, 'expo-env.d.ts')
  if (!fs.existsSync(env)) fs.writeFileSync(env, '/// <reference types="expo/types" />\n')

  const failures = (await Promise.all(CHECKS.map(run))).filter((result) => !result.ok)
  if (failures.length === 0) {
    fs.mkdirSync(path.dirname(cache), { recursive: true })
    fs.writeFileSync(cache, current)
    return
  }

  const details = failures
    .map(({ name, output }) => `### ${name}\n${output.trim().slice(-3000)}`)
    .join('\n\n')
  // 直した後の Stop でも失敗したら、ループを避けるため止めずに利用者へ知らせる
  if (input.stop_hook_active) {
    process.stdout.write(
      JSON.stringify({
        systemMessage: `終了前の確認が、直した後も失敗しています: ${failures.map((f) => f.name).join('、')}\n\n${details}`,
      }),
    )
    return
  }
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason: `終了前の確認が失敗しました。ルールを緩めずに直してください(guardrail.md)。\n\n${details}`,
    }),
  )
}

main().catch((error) => {
  // 確認そのものが動かないときは、作業を止めずに利用者へ知らせる
  process.stdout.write(
    JSON.stringify({ systemMessage: `終了前の確認を実行できませんでした。\n${error.message}` }),
  )
})
