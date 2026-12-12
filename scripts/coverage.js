#!/usr/bin/env node
/**
 * 作業ツリーと base のカバレッジを計測して比べる。CI と Claude Code の hook が使う。
 *
 *   node scripts/coverage.js [--base <ref>] [--markdown <出力先>]
 *
 * 低下は警告するだけで、失敗にはしない。終了コードが 0 以外になるのは、作業ツリーを計測できないとき。
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { parseArgs } = require('node:util')

/** 合計がこのポイント数以上下がったら警告する */
const WARN_DROP_POINTS = 2
/** [Istanbul の指標, 表示名, 網羅基準での呼び方] */
const METRICS = [
  ['lines', '行', 'C0(命令網羅)'],
  ['statements', '文', 'C0(命令網羅)'],
  ['branches', '分岐', 'C1(分岐網羅)'],
  ['functions', '関数', '—'],
]

const run = (command, args, cwd) =>
  execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  })

/** dir のテストを実行し、{ total, files } を返す。計測対象は、どちらの側も作業ツリーの設定にそろえる */
function measure(dir, collectCoverageFrom, coverageDirectory) {
  const summaryPath = path.join(coverageDirectory, 'coverage-summary.json')
  // 前回の結果を、今回の結果として読まないようにする
  fs.rmSync(summaryPath, { force: true })

  run(
    process.execPath,
    [
      path.join(dir, 'node_modules/jest/bin/jest.js'),
      '--ci',
      '--coverage',
      '--watchman=false',
      `--coverageDirectory=${coverageDirectory}`,
      // base の設定にレポーターがなくても読めるように、ここで指定する(lcov は HTML の確認用)
      '--coverageReporters=json-summary',
      '--coverageReporters=lcov',
      ...collectCoverageFrom.map((pattern) => `--collectCoverageFrom=${pattern}`),
    ],
    dir,
  )

  const { total, ...byPath } = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  const files = Object.fromEntries(
    Object.entries(byPath).map(([file, summary]) => [path.relative(dir, file), summary]),
  )
  return { total, files }
}

/** base のコミットを一時ディレクトリに展開して計測する。作業ツリーと git の状態は変えない */
function measureBase(root, commit, collectCoverageFrom) {
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-base-')))
  try {
    const dir = path.join(temp, 'source')
    fs.mkdirSync(dir)
    const archive = path.join(temp, 'source.tar')
    run('git', ['archive', `--output=${archive}`, commit], root)
    run('tar', ['-xf', archive, '-C', dir], root)

    const readLock = (base) => fs.readFileSync(path.join(base, 'package-lock.json'), 'utf8')
    // 依存が同じなら、入れ直さずに作業ツリーの node_modules を使う
    if (readLock(dir) === readLock(root)) {
      fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir')
    } else {
      run('npm', ['ci', '--no-audit', '--no-fund'], dir)
    }
    return measure(dir, collectCoverageFrom, path.join(temp, 'coverage'))
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

/** 計測対象の行がないと pct は数値にならない */
const percent = (summary, metric) => {
  const value = summary?.[metric]?.pct
  return typeof value === 'number' ? value : null
}
const difference = (base, head) =>
  base === null || head === null ? null : Math.round((head - base) * 100) / 100
const formatPercent = (value) => (value === null ? '—' : `${value.toFixed(2)}%`)
const formatDifference = (value) =>
  value === null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(2)}`

function findDrops(base, head) {
  if (!base) return []
  return METRICS.flatMap(([metric, label]) => {
    const before = percent(base.total, metric)
    const after = percent(head.total, metric)
    const delta = difference(before, after)
    if (delta === null || delta > -WARN_DROP_POINTS) return []
    return [
      `${label}: ${formatPercent(before)} → ${formatPercent(after)} (${formatDifference(delta)})`,
    ]
  })
}

/** 行カバレッジが変わったファイルと、増減したファイル */
function changedFiles(base, head) {
  const names = [...new Set([...Object.keys(base.files), ...Object.keys(head.files)])].sort()
  return names.flatMap((name) => {
    const before = percent(base.files[name], 'lines')
    const after = percent(head.files[name], 'lines')
    if (before === after) return []
    const note = !base.files[name] ? '(追加)' : !head.files[name] ? '(対象外または削除)' : ''
    return [
      `| \`${name}\`${note} | ${formatPercent(before)} | ${formatPercent(after)} | ${formatDifference(difference(before, after))} |`,
    ]
  })
}

function toMarkdown({ base, head, baseCommit, baseError, drops }) {
  const lines = ['## カバレッジ', '']
  if (baseError) {
    lines.push('> [!WARNING]', '> base を計測できなかったため、比較していません。', '')
  } else if (drops.length > 0) {
    lines.push('> [!WARNING]', `> カバレッジが ${WARN_DROP_POINTS} ポイント以上下がっています。`)
    lines.push(...drops.map((drop) => `> - ${drop}`), '')
  }

  lines.push(
    `| 指標 | 相当 | base (\`${baseCommit?.slice(0, 7) ?? '—'}\`) | この変更 | 差 |`,
    '|---|---|---:|---:|---:|',
  )
  for (const [metric, label, equivalent] of METRICS) {
    const before = percent(base?.total, metric)
    const after = percent(head.total, metric)
    const { covered, total } = head.total[metric]
    lines.push(
      `| ${label} | ${equivalent} | ${formatPercent(before)} | ${formatPercent(after)} (${covered}/${total}) | ${formatDifference(difference(before, after))} |`,
    )
  }

  lines.push(
    '',
    '行と文は C0、分岐は C1 に相当します。C2(条件網羅)は計測していません。分岐は、`if` の真偽、三項演算子、`switch` の `case`、`&&` `||` `??` の各項を通ったかを数えます。',
  )

  const files = base ? changedFiles(base, head) : []
  if (files.length > 0) {
    lines.push(
      '',
      '<details>',
      `<summary>行カバレッジが変わったファイル(${files.length})</summary>`,
      '',
    )
    lines.push('| ファイル | base | この変更 | 差 |', '|---|---:|---:|---:|', ...files)
    lines.push('', '</details>')
  }
  lines.push(
    '',
    '計測対象は `package.json` の `jest.collectCoverageFrom` です(base にも同じ設定を使います)。',
  )
  return `${lines.join('\n')}\n`
}

function compareCoverage({ root, baseRef = 'origin/main' }) {
  const { jest } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const head = measure(root, jest.collectCoverageFrom, path.join(root, 'coverage'))

  let base = null
  let baseCommit = null
  let baseError = null
  try {
    // 分岐したあとに base へ入った変更は、差に含めない
    baseCommit = run('git', ['merge-base', baseRef, 'HEAD'], root).trim()
    base = measureBase(root, baseCommit, jest.collectCoverageFrom)
  } catch (error) {
    baseError = error.stderr || error.message
  }

  const drops = findDrops(base, head)
  const markdown = toMarkdown({ base, head, baseCommit, baseError, drops })
  return { markdown, drops, baseError }
}

module.exports = { compareCoverage, WARN_DROP_POINTS }

if (require.main === module) {
  const { values } = parseArgs({
    options: { base: { type: 'string' }, markdown: { type: 'string' } },
  })
  try {
    const root = run('git', ['rev-parse', '--show-toplevel'], process.cwd()).trim()
    const { markdown, drops, baseError } = compareCoverage({ root, baseRef: values.base })
    process.stdout.write(markdown)
    if (values.markdown) fs.writeFileSync(values.markdown, markdown)
    if (baseError) console.error(baseError)
    if (process.env.GITHUB_ACTIONS) {
      if (baseError) console.log('::warning title=カバレッジ::base を計測できませんでした')
      for (const drop of drops) console.log(`::warning title=カバレッジの低下::${drop}`)
    }
  } catch (error) {
    console.error(error.stderr || error.message)
    process.exit(1)
  }
}
