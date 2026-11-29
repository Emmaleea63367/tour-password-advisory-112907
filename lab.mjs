import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

const fixtureFile = new URL('./data/peers.json', import.meta.url)
export async function loadPeers() {
  return JSON.parse(await readFile(fixtureFile, 'utf8'))
}

function json(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(value))
}

async function readBody(req) {
  let raw = ''
  for await (const part of req) {
    raw += part
    if (raw.length > 16_384) throw new Error('请求过大')
  }
  return JSON.parse(raw)
}

function callScript(scripts, attempts, peer, operation, key, res) {
  const rows = scripts[peer]?.[operation]?.[key]
  if (!Array.isArray(rows)) return json(res, 404, { error: '合成来源没有该记录' })
  const id = JSON.stringify([peer, operation, key])
  const attempt = attempts.get(id) ?? 0
  attempts.set(id, attempt + 1)
  const { status = 200, body } = rows[Math.min(attempt, rows.length - 1)]
  return json(res, status, body)
}

export async function createPeer(peer) {
  const { sources, scripts } = await loadPeers()
  if (!(Object.hasOwn(sources, peer))) throw new Error('未知合成来源')
  const routes = scripts[peer] ?? {}
  const attempts = new Map()
  return createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname
      if (req.method === 'GET' && pathname === '/records') return json(res, 200, sources[peer])
      const match = /^\/calls\/([a-z0-9-]+)$/.exec(pathname)
      if (req.method === 'POST' && match && Object.hasOwn(routes, match[1])) {
        const { key } = await readBody(req)
        if (typeof key !== 'string' || !key.length) return json(res, 400, { error: '缺少查询键' })
        return callScript(scripts, attempts, peer, match[1], key, res)
      }
      return json(res, 404, { error: '合成来源没有该接口' })
    } catch {
      return json(res, 400, { error: '请求无法读取' })
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [peer, port = '4310'] = process.argv.slice(2)
  const server = await createPeer(peer)
  server.listen(Number(port), '127.0.0.1', () => {
    console.log(`合成来源 ${peer} 正在监听 http://127.0.0.1:${server.address().port}`)
  })
}
