import { NULL } from '../util'
import { formatUri } from './normalizeUri'
import { type UriSegment, parseUri } from './parseUri'
export const parents = (path: UriSegment): string[] => {
  const paths = parseUri(path)
  const result: string[] = []
  for (let i = paths.length - 2; i >= 0; --i) {
    const current = formatUri(paths.slice(0, i + 1))
    result.push(current)
  }
  return result
}

export const parent = (path: UriSegment): string | null => {
  const paths = parseUri(path)
  if (paths.length < 2) return NULL
  return formatUri(paths.slice(0, -1))
}
