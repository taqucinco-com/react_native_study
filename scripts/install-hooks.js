#!/usr/bin/env node
/**
 * `npm install` の prepare から呼び、lefthook.yml の git フックを入れる。
 * npm 11 は依存の install スクリプトを既定で止めるので、lefthook 自身の postinstall には頼らない。
 * CI と、git の管理下にない場所(EAS Build などのアーカイブ)では何もしない。失敗しても install は止めない。
 */
const { execFileSync } = require('node:child_process')

const enabled = (value) => Boolean(value) && value !== '0' && value !== 'false'

const inWorkTree = () => {
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

if (!enabled(process.env.CI) && inWorkTree()) {
  try {
    // Windows でも動くように、.bin のシェルスクリプトを通さず node で実行する
    execFileSync(process.execPath, [require.resolve('lefthook/bin/index.js'), 'install'], {
      stdio: 'inherit',
    })
  } catch (error) {
    console.warn(
      `git フックを入れられませんでした。\`npx lefthook install\` を実行してください。\n${error.message}`,
    )
  }
}
