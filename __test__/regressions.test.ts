import { describe, it, expect } from 'vitest'
import {
  get,
  insert,
  isCircular,
  mv,
  rm,
  set,
  swap,
  walkBottomUpDFS,
} from '../src'
import { mv as immutableMove } from '../src/immer'

function rejectsWithoutChanges(data: unknown, operation: () => unknown) {
  const before = structuredClone(data)
  expect.soft(operation).toThrow()
  expect(data).toStrictEqual(before)
}

describe('write integrity', () => {
  it('rejects moving a node into its descendant', () => {
    const data = { a: { b: {} } }
    rejectsWithoutChanges(data, () => mv(data, 'a', 'a/b'))
  })
  it('rejects the same move in Immer', () => {
    const data = { a: { b: {} } }
    rejectsWithoutChanges(data, () => immutableMove(data, 'a', 'a/b'))
  })
  it('checks bounds before removing a nested source', () => {
    const data = [{ x: 1 }, { x: 2 }]
    rejectsWithoutChanges(data, () => mv(data, '1/x', '-1'))
  })
  it.each([
    ['a', 'a/b'],
    ['a/b', 'a'],
  ])('rejects swapping %s with %s', (a, b) => {
    const data = { a: { b: 1 } }
    rejectsWithoutChanges(data, () => swap(data, a, b))
  })
  it('rejects a nonnumeric move destination', () => {
    const data = [1, 2, 3]
    rejectsWithoutChanges(data, () => mv(data, 1, 'bad'))
  })
  it('lifts a child exactly once and preserves identity', () => {
    const child = { id: 1 }
    const data = [{ x: child }]
    mv(data, '0/x', '0')
    expect(data).toStrictEqual([child, {}])
    expect(data[0]).toBe(child)
  })
  it('rejects a missing source', () => {
    const data = [1, 2]
    rejectsWithoutChanges(data, () => mv(data, 9, 0))
  })
  it('rejects a nonnumeric insert index', () => {
    const data = [1, 2]
    rejectsWithoutChanges(data, () => insert(data, 'bad', 3))
  })
  it('creates no extra array properties on invalid set', () => {
    const data = [1, 2]
    set(data, '/bad', 3)
    expect(Object.keys(data)).toEqual(['0', '1'])
    expect(data).toStrictEqual([1, 2])
  })
  it('ignores removal below null', () => {
    const data = { a: null }
    expect(rm(data, 'a/b')).toBe(data)
    expect(data).toStrictEqual({ a: null })
  })
})
it('stops bottom-up DFS before siblings and ancestors', async () => {
  const visited: unknown[] = []
  await walkBottomUpDFS({ a: { b: 1, c: 2 } }, (_, key, __, ctx) => {
    visited.push(key)
    ctx.stop()
  })
  expect(visited).toEqual(['b'])
})
it('checks null-prototype objects for cycles', () => {
  const data = Object.assign(Object.create(null), { a: 1 })
  expect(isCircular(data)).toBe(false)
  data.self = data
  expect(isCircular(data)).toBe(true)
})
it('resolves bare root selectors', () => {
  expect(get([1, 2], '@last')).toBe(2)
  expect(get([1, 2], '[@first]')).toBe(1)
})

it('moves in both directions for all 408 valid index pairs and placements', () => {
  let count = 0
  for (let n = 1; n <= 8; n++) {
    const values = Array.from({ length: n }, (_, i) => i)
    for (const from of values)
      for (const to of values)
        for (const direction of ['before', 'after'] as const) {
          const data = values.slice()
          const expected = values.slice()
          if (from !== to) {
            expected.splice(from, 1)
            expected.splice(
              expected.indexOf(to) + Number(direction === 'after'),
              0,
              from,
            )
          }
          mv(data, from, to, direction)
          expect(data).toEqual(expected)
          count++
        }
  }
  expect(count).toBe(408)
})

it('resolves array selectors before moving or inserting into nested lists', () => {
  const data = { items: [{ list: [1, 2] }] }
  insert(data, 'items/@first/list/1', 3)
  mv(data, 'items/@last/list/0', 'items/0/list/2', 'after')
  expect(data.items[0].list).toEqual([3, 2, 1])
})
