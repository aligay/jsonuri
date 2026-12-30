import { describe, expect, it } from 'vitest'
import * as api from '../src/immer'

describe('jsonuri/immer', () => {
  it('shares untouched branches and preserves the input', () => {
    const data = { user: { name: 'Neo' }, list: [1] }
    const next = api.set(data, 'user/name', 'Tom')
    expect(next.user.name).toBe('Tom')
    expect(data.user.name).toBe('Neo')
    expect(next.list).toBe(data.list)
    expect(api.set(next, 'user/name', 'Tom')).toBe(next)
    expect(api.update(next, () => {})).toBe(next)
  })

  it('applies each array operation to an independent draft', () => {
    const list = [1, 2, 3]
    expect(api.rm(list, 1)).toEqual([1, 3])
    expect(api.insert(list, 0, 4, 'after')).toEqual([1, 4, 2, 3])
    expect(api.mv(list, 2, 0)).toEqual([3, 1, 2])
    expect(api.swap(list, 0, 2)).toEqual([3, 2, 1])
    expect(api.up(list, 2, 2)).toEqual([3, 1, 2])
    expect(api.down(list, 0)).toEqual([2, 1, 3])
    expect(list).toEqual([1, 2, 3])
  })

  it('binds all seven methods to the same draft in order', () => {
    const data = { list: [1, 2, 3] }
    const next = api.update(data, ({ set, rm, insert, mv, swap, up, down }) => {
      set('list/0', 4)
      rm('list/1')
      insert('list/1', 5)
      mv('list/2', 'list/0')
      swap('list/0', 'list/1')
      up('list/2')
      down('list/0', 2)
    })
    expect(next.list).toEqual([5, 3, 4])
    expect(data.list).toEqual([1, 2, 3])
  })

  it('discards draft changes when an operation throws', () => {
    const data = { list: [1] }
    expect(() =>
      api.update(data, ({ set, insert }) => {
        set('list/0', 2)
        insert('list/3', 3)
      }),
    ).toThrow()
    expect(data.list).toEqual([1])
  })
})
