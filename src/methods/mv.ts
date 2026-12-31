import {
  delValue,
  type Direction,
  insertValue,
  isArray,
  isObject,
} from '../util'
import { isAncestor, locate } from './writePath'
import { formatUri } from './normalizeUri'
import set from './set'

export default (
  data: any,
  fromUri: string | number,
  toUri: string | number,
  direction: Direction = 'before',
): void => {
  const source = locate(data, fromUri)
  if (!source.exists) throw new Error('Missing move source')
  const target = locate(data, toUri)
  if (source.parent === target.parent && source.key === target.key) return
  if (isAncestor(source.keys, target.keys))
    throw new Error('Cannot move into a descendant')

  const value = source.parent[source.key]
  if (isArray(target.parent)) {
    const index = Number(target.key)
    insertValue(target.parent, index, value, direction)
    // Insertion before the source shifts it only within the same array.
    const shifted =
      source.parent === target.parent && index < Number(source.key)
    delValue(source.parent, shifted ? Number(source.key) + 1 : source.key)
    return
  }

  const destination = target.parent[target.key]
  if (!target.exists || !isObject(destination))
    throw new Error('Expected an object destination')
  // Preserve the existing object move convention: copy the full source uri.
  const dest = locateDestination(destination, source.keys)
  set(dest.parent, formatUri(dest.keys), value)
  delValue(source.parent, source.key)
}

function locateDestination(parent: any, keys: string[]) {
  for (const [i, key] of keys.entries()) {
    if (!isObject(parent)) throw new Error('Invalid move destination')
    if (!Object.prototype.hasOwnProperty.call(parent, key)) {
      if (isArray(parent)) throw new Error('Expected an object destination')
      return { parent, keys: keys.slice(i) }
    }
    parent = parent[key]
  }
  throw new Error('Move destination already exists')
}
