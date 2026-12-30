import { expect, it } from 'vitest'
import * as uri from '../src'

it('preserves literal slashes when building paths', () => {
  const path = 'a\\/b/c\\/d/leaf'
  expect(uri.normalizeUri('a\\/b/./c\\/d/leaf')).toBe(path)
  expect(uri.parent(path)).toBe('a\\/b/c\\/d')
  expect(uri.parents(path)).toEqual(['a\\/b/c\\/d', 'a\\/b'])
  expect(uri.normalizeUri('\\/\\/')).toBe('\\/\\/')
})

it('edits the escaped key independently of nested keys', () => {
  const data = { 'a/b': [1], a: { b: [2] } }
  uri.insert(data, 'a\\/b/0', 3)
  uri.set(data, 'a\\/b/1', 4)
  expect(uri.get(data, 'a\\/b')).toEqual([3, 4])
  uri.rm(data, 'a\\/b')
  expect(data).toEqual({ a: { b: [2] } })
})

it.each([
  uri.walkTopDownDFS,
  uri.walkBottomUpDFS,
  uri.walkTopDownBFS,
  uri.walkBottomUpBFS,
])('returns reusable escaped paths in %s', async (walk) => {
  const data = { 'a/b': { '/': 1 }, a: { b: 2 } }
  const paths: string[] = []
  await walk(data, (value, key, parent, ctx) => {
    if (key === null) return
    paths.push(ctx.uri)
    expect(uri.get(data, ctx.uri)).toBe(value)
  })
  expect(paths).toContain('a\\/b/\\/')
})

it('moves between arrays with distinct escaped and nested paths', () => {
  const data = { 'a/b': [1, 2], a: { b: [3] } }
  uri.mv(data, 'a\\/b/1', 'a/b/0')
  expect(data).toEqual({ 'a/b': [1], a: { b: [2, 3] } })
})
