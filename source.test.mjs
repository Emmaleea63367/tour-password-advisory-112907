import { equal, ok } from 'node:assert/strict'
import { test } from 'node:test'
import { loadPeers } from './lab.mjs'

test('确证只引用合成版本并保有不同登录依据', async () => {
  const { sources, scripts } = await loadPeers()
  const byId = (peer, id) => sources[peer].find(row => row.id === id)
  const old = byId('local-identities', 'walk-81')
  const current = byId('local-identities', 'walk-82')
  equal(old.account, current.account)
  ok(old.reference !== current.reference)
  const stillUsed = byId('local-identities', 'session-old')
  ok(stillUsed.startedAt < old.validTo)
  equal(stillUsed.credential, old.id)
  const result = scripts.confirmation.verify[`notice-a:${old.reference}`].at(-1).body
  ok(result.time > current.validFrom)
  equal(scripts.confirmation['query-receipt']['r-7'].at(-1).body.reference, 'r-7')
})
