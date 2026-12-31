import { isArray, isObject, noop } from '../util'
import isCircular from './isCircular'
import { formatUri } from './normalizeUri'

export type WalkContext = {
  uri: string
  stop: () => void
}

type MaybePromise<T> = T | Promise<T>

export type WalkCallback = (
  val: any,
  key: string,
  parent: any,
  ctx: WalkContext,
) => MaybePromise<void>

export type WalkSyncCallback = (
  val: any,
  key: string,
  parent: any,
  ctx: WalkContext,
) => void

/**
 * Internal walk method that both sync and async methods are derived from
 */
// const _walk = (
//   obj: any,
//   callback: WalkSyncCallback = noop,
//   options: {
//     order: 'topDown' | 'bottomUp'
//     algorithm: 'DFS' | 'BFS'
//   },
// ): void => {
//   if (isCircular(obj)) throw new Error('Input object is a circular structure')

//   const uris: string[] = []
//   let isStopped = false
//   const ctx = (): WalkContext => ({
//     uri: formatUri(uris),
//     stop: () => {
//       isStopped = true
//     },
//   })

//   if (options.algorithm === 'DFS') {
//     const dfs = (
//       val: any,
//       key: string | null = null,
//       parent: any = null,
//     ): void => {
//       if (isStopped) return
//       if (key !== null) uris.push(key)

//       options.order === 'topDown' && callback(val, key!, parent, ctx())

//       if (!isStopped && (isObject(val) || isArray(val))) {
//         for (const [k, v] of Object.entries(val)) {
//           dfs(v, k, val)
//           if (isStopped) break
//         }
//       }

//       options.order === 'bottomUp' && callback(val, key!, parent, ctx())
//       if (key !== null) uris.pop()
//     }

//     dfs(obj)
//   } else {
//     // BFS
//     if (options.order === 'topDown') {
//       const queue = [
//         { val: obj, key: UNDEFINED, parent: UNDEFINED, uris: [] as string[] },
//       ]

//       while (queue.length && !isStopped) {
//         const { val, key, parent, uris: currentUris } = queue.shift()!
//         uris.splice(0, uris.length, ...currentUris)

//         callback(val, key!, parent, ctx())
//         if (isStopped) break

//         if (isObject(val) || isArray(val)) {
//           for (const [k, v] of Object.entries(val)) {
//             queue.push({
//               val: v,
//               key: k,
//               parent: val,
//               uris: [...currentUris, k],
//             })
//           }
//         }
//       }
//     } else {
//       // Bottom-up BFS
//       const queue = [
//         { val: obj, key: UNDEFINED, parent: UNDEFINED, uris: [] as string[] },
//       ]
//       const postOrder = []

//       while (queue.length && !isStopped) {
//         const item = queue.shift()!
//         postOrder.push(item)

//         if (isObject(item.val) || isArray(item.val)) {
//           for (const [k, v] of Object.entries(item.val)) {
//             queue.push({
//               val: v,
//               key: k,
//               parent: item.val,
//               uris: [...item.uris, k],
//             })
//           }
//         }
//       }

//       while (postOrder.length && !isStopped) {
//         const { val, key, parent, uris: currentUris } = postOrder.pop()!
//         uris.splice(0, uris.length, ...currentUris)
//         callback(val, key!, parent, ctx())
//       }
//     }
//   }
// }

// Track only the active path. Shared subtrees can be visited again.
async function walkDFS(obj: any, callback: WalkCallback, bottomUp: boolean) {
  const ancestors = new Set<object>()
  const uris: string[] = []
  let stopped = false
  const stop = () => {
    stopped = true
  }

  async function visit(
    val: any,
    key: string | null,
    parent: any,
  ): Promise<void> {
    const container = isObject(val)
    if (container && ancestors.has(val))
      throw new Error('Input object is a circular structure')
    if (key !== null) uris.push(key)
    // Top-down DFS historically skips the root.
    if (!bottomUp && key !== null) {
      await callback(val, key, parent, { uri: formatUri(uris), stop })
      if (stopped) return
    }
    if (container) {
      ancestors.add(val)
      for (const k of Object.keys(val)) {
        await visit(val[k], k, val)
        if (stopped) return
      }
      ancestors.delete(val)
    }
    if (bottomUp)
      await callback(val, key!, parent, { uri: formatUri(uris), stop })
    if (key !== null) uris.pop()
  }

  await visit(obj, null, null)
}

const walkTopDownDFS = (obj: any, onEnter: WalkCallback = noop) =>
  walkDFS(obj, onEnter, false)
const walkBottomUpDFS = (obj: any, onLeave: WalkCallback = noop) =>
  walkDFS(obj, onLeave, true)

/**
 * Breadth-First Search (BFS) - Top-Down traversal
 */
const walkTopDownBFS = async (
  obj: any,
  onEnter: WalkCallback = noop,
): Promise<void> => {
  if (isCircular(obj)) throw new Error('Input object is a circular structure')

  const uris: string[] = []
  const queue: { val: any; key: string | null; parent: any; uris: string[] }[] =
    [{ val: obj, key: null, parent: null, uris: [] }]
  let isStopped = false

  const createContext = (): WalkContext => ({
    uri: formatUri(uris),
    stop: () => {
      isStopped = true
    },
  })

  while (queue.length && !isStopped) {
    const { val, key, parent, uris: currentUris } = queue.shift()!
    uris.splice(0, uris.length, ...currentUris)

    const ctx = createContext()
    await Promise.resolve(onEnter(val, key!, parent, ctx))
    if (isStopped) break

    if (isObject(val) || isArray(val)) {
      for (const [k, v] of Object.entries(val)) {
        queue.push({ val: v, key: k, parent: val, uris: [...currentUris, k] })
      }
    }
  }
}

/**
 * Synchronous Breadth-First Search (BFS) - Top-Down traversal
 */
// const walkTopDownBFSSync = (
//   obj: any,
//   onEnter: WalkSyncCallback = noop,
// ): void => {
//   _walk(obj, onEnter, { order: 'topDown', algorithm: 'BFS' })
// }

/**
 * Breadth-First Search (BFS) - Bottom-Up traversal
 */
const walkBottomUpBFS = async (
  obj: any,
  onLeave: WalkCallback = noop,
): Promise<void> => {
  if (isCircular(obj)) throw new Error('Input object is a circular structure')

  const uris: string[] = []
  const queue: { val: any; key: string | null; parent: any; uris: string[] }[] =
    [{ val: obj, key: null, parent: null, uris: [] }]
  let isStopped = false

  const createContext = (): WalkContext => ({
    uri: formatUri(uris),
    stop: () => {
      isStopped = true
    },
  })

  const postOrder: typeof queue = []

  while (queue.length && !isStopped) {
    const { val, key, parent, uris: currentUris } = queue.shift()!
    postOrder.push({ val, key, parent, uris: currentUris })

    if (isObject(val) || isArray(val)) {
      for (const [k, v] of Object.entries(val)) {
        queue.push({ val: v, key: k, parent: val, uris: [...currentUris, k] })
      }
    }
  }

  while (postOrder.length && !isStopped) {
    const { val, key, parent, uris: currentUris } = postOrder.pop()!
    uris.splice(0, uris.length, ...currentUris)

    if (!isStopped) await onLeave(val, key!, parent, createContext())
  }
}

/**
 * Synchronous Breadth-First Search (BFS) - Bottom-Up traversal
 */
// const walkBottomUpBFSSync = (
//   obj: any,
//   onLeave: WalkSyncCallback = noop,
// ): void => {
//   _walk(obj, onLeave, { order: 'bottomUp', algorithm: 'BFS' })
// }

// Export aliases and methods
export {
  walkTopDownDFS as walk,
  walkBottomUpBFS,
  // walkBottomUpBFSSync,
  walkBottomUpDFS,
  // walkBottomUpDFSSync,
  // walkTopDownDFSSync as walkSync,
  walkTopDownBFS,
  // walkTopDownBFSSync,
  walkTopDownDFS,
}
