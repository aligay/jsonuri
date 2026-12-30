// Run after pnpm run build with node --test docs/v5.contract.mjs
import {
  get,
  insert,
  isCircular,
  mv,
  normalizeUri,
  rm,
  walkBottomUpDFS,
} from 'jsonuri'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'

test('CommonJS entry point', () => {
  const api = createRequire(import.meta.url)('jsonuri')
  assert.equal(api.get({ a: 1 }, 'a'), 1)
})

test('root array selectors follow the same rules as nested selectors', () => {
  assert.equal(get([1, 2], '@last'), 2)
  assert.equal(get([1, 2], '/@last'), 2)
})

test('normalization preserves the selected key', () => {
  const data = { 'a/b': { c: 1 }, a: { b: { c: 2 } } }
  const path = 'a\\/b/c'
  assert.equal(get(data, path), 1)
  assert.equal(get(data, normalizeUri(path)), 1)
})

test('absolute paths can delete a top-level key', () => {
  const data = { a: 1 }
  rm(data, '/a')
  assert.deepEqual(data, {})
})

test('moving into a descendant fails without detaching the source', () => {
  const data = { a: { b: {} } }
  const original = data.a
  assert.throws(() => mv(data, 'a', 'a/b'))
  assert.deepEqual(data, { a: { b: {} } })
  assert.equal(data.a, original)
})

test('lifting a child before its parent moves it exactly once', () => {
  const child = { id: 1 }
  const data = [{ kids: [child] }, 2]
  mv(data, '0/kids/0', '0', 'before')
  assert.deepEqual(data, [child, { kids: [] }, 2])
  assert.equal(data[0], child)
})

test('invalid insert index fails without editing the array', () => {
  const data = [1, 2]
  assert.throws(() => insert(data, 'oops', 3))
  assert.deepEqual(data, [1, 2])
})

test('bottom-up stop prevents callbacks on the way back up', async () => {
  const keys = []
  await walkBottomUpDFS({ a: { b: 1 } }, (_, key, parent, ctx) => {
    keys.push(key)
    ctx.stop()
  })
  assert.deepEqual(keys, ['b'])
})

test('null-prototype records support cycle detection', () => {
  const data = Object.assign(Object.create(null), { a: 1 })
  assert.equal(isCircular(data), false)
  data.self = data
  assert.equal(isCircular(data), true)
})
