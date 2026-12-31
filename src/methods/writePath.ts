import { isArray, isObject, THE_INDEX_OUT_OF_BOUNDS } from '../util'
import { parseUri } from './parseUri'

export const isArrayIndex = (key: string) =>
  /^(0|[1-9]\d*)$/.test(key) && Number(key) < 0xffffffff

export const isAncestor = (a: string[], b: string[]) =>
  a.length < b.length && a.every((key, i) => key === b[i])

// Capture the container before a splice can change the path to it.
export function locate(data: any, path: string | number) {
  const keys = parseUri(path)
  if (!keys.length) throw new Error('Expected a non-root path')
  let parent = data
  for (let i = 0; i < keys.length; i++) {
    let key = keys[i]
    if (isArray(parent) && key.startsWith('@')) {
      const offset = key.match(/^@length-(\d+)$/)
      const index =
        key === '@first'
          ? 0
          : key === '@last'
            ? parent.length - 1
            : offset
              ? parent.length - Number(offset[1])
              : -1
      if (index < 0 || index >= parent.length)
        throw new Error(THE_INDEX_OUT_OF_BOUNDS)
      keys[i] = key = String(index)
    }
    if (
      !isObject(parent) ||
      ['__proto__', 'constructor', 'prototype'].includes(key)
    )
      throw new Error('Invalid write path')
    if (isArray(parent) && !isArrayIndex(key))
      throw new Error(THE_INDEX_OUT_OF_BOUNDS)
    const exists = Object.prototype.hasOwnProperty.call(parent, key)
    if (i === keys.length - 1) return { keys, parent, key, exists }
    if (!exists) throw new Error('Missing parent')
    parent = parent[key]
  }
  throw new Error('Invalid write path')
}
