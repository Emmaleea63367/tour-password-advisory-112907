import { deepEqual, equal, ok } from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { test } from 'node:test'
import { createPeer, loadPeers } from './lab.mjs'

function call(port, method, path, payload) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path }, res => {
      res.setEncoding('utf8')
      let data = ''
      res.on('data', part => { data += part })
      res.on('end', () => resolve([res.statusCode, JSON.parse(data)]))
      res.on('error', reject)
    })
    req.on('error', reject)
    req.end(payload === undefined ? undefined : JSON.stringify(payload))
  })
}

const { sources, scripts } = await loadPeers()
test('业务来源的合成记录标识唯一且所有固定调用均可访问', async t => {
  ok(Object.keys(sources).length >= 2)
  for (const [peer, records] of Object.entries(sources)) {
    await t.test(peer, async t => {
      ok(Array.isArray(records) && records.length)
      equal(new Set(records.map(record => record.id)).size, records.length)
      ok(records.every(record => typeof record.id === 'string' && typeof record.kind === 'string'))
      const server = await createPeer(peer)
      const ready = once(server, 'listening')
      server.listen(0, '127.0.0.1')
      await ready
      t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())))
      const { port } = server.address()
      deepEqual(await call(port, 'GET', '/records'), [200, records])
      for (const [operation, keys] of Object.entries(scripts[peer] ?? {})) {
        for (const [key, steps] of Object.entries(keys)) {
          ok(steps.length)
          for (const step of steps) {
            deepEqual(await call(port, 'POST', `/calls/${operation}`, { key }), [step.status ?? 200, step.body])
          }
          const last = steps.at(-1)
          deepEqual(await call(port, 'POST', `/calls/${operation}`, { key }), [last.status ?? 200, last.body])
        }
        equal((await call(port, 'POST', `/calls/${operation}`, {}))[0], 400)
        equal((await call(port, 'POST', `/calls/${operation}`, { key: 'missing' }))[0], 404)
      }
    })
  }
  for (const peer of Object.keys(scripts)) ok(Object.hasOwn(sources, peer))
})
