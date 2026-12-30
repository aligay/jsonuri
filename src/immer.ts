import { produce } from 'immer'
import * as core from './index'

type Mutation<Args extends unknown[]> = (data: object, ...args: Args) => unknown

function immutable<Args extends unknown[]>(mutate: Mutation<Args>) {
  return <T extends object>(data: T, ...args: Args): T =>
    produce(data, (draft) => {
      // Some core methods return the root. Never return it as a replacement.
      mutate(draft, ...args)
    })
}

export const set = immutable(core.set)
export const rm = immutable(core.rm)
export const insert = immutable(core.insert)
export const mv = immutable(core.mv)
export const swap = immutable(core.swap)
export const up = immutable(core.up)
export const down = immutable(core.down)

function operations(draft: object) {
  function bind<Args extends unknown[]>(mutate: Mutation<Args>) {
    return (...args: Args): void => {
      mutate(draft, ...args)
    }
  }

  return {
    set: bind(core.set),
    rm: bind(core.rm),
    insert: bind(core.insert),
    mv: bind(core.mv),
    swap: bind(core.swap),
    up: bind(core.up),
    down: bind(core.down),
  }
}

export type UpdateOperations = ReturnType<typeof operations>

/** Apply all operations synchronously to one Immer draft. */
export function update<T extends object>(
  data: T,
  recipe: (ops: UpdateOperations) => void,
): T {
  return produce(data, (draft) => {
    recipe(operations(draft))
  })
}
