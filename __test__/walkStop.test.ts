import { it, expect } from 'vitest'
import { walk, walkBottomUpDFS, walkTopDownBFS, walkBottomUpBFS } from '../src'

for (const fn of [walk, walkBottomUpDFS, walkTopDownBFS, walkBottomUpBFS]) {
  it(fn.name + ' stops callbacks after the first async match', async () => {
    const visited: string[] = []
    await fn({ a: { b: 1 }, c: 2 }, async (_, key, parent, ctx) => {
      await Promise.resolve()
      visited.push(ctx.uri)
      return ctx.stop()
    })
    expect(visited).toHaveLength(1)
  })
}
for (const fn of [walk, walkBottomUpDFS]) {
  it(fn.name + ' never reads the next sibling after a match', async () => {
    let reads = 0
    const visited: string[] = []
    await fn(
      {
        hit: 1,
        get later() {
          reads++
          return 2
        },
      },
      (value, key, parent, ctx) => {
        visited.push(key)
        if (value === 1) return ctx.stop()
      },
    )
    expect(visited).toEqual(['hit'])
    expect(reads).toBe(0)
  })
  it(
    fn.name + ' visits a shared subtree twice without reporting a cycle',
    async () => {
      const shared = { x: 1 }
      const hits: string[] = []
      await fn({ a: shared, b: shared }, (value, key, parent, ctx) => {
        if (value === 1) hits.push(ctx.uri)
      })
      expect(hits).toEqual(['a/x', 'b/x'])
    },
  )
}
