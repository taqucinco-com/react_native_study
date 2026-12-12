// storybook-static を配信する。コンテナ内で動かすので、依存パッケージを使わない
const { createReadStream, statSync } = require('node:fs')
const { createServer } = require('node:http')
const { extname, join, normalize } = require('node:path')

const root = join(__dirname, '../../storybook-static')
const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost')
  const file = join(root, normalize(decodeURIComponent(pathname)))
  try {
    if (!statSync(file).isFile()) throw new Error('not a file')
  } catch {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(response)
}).listen(6007, '127.0.0.1')
