import { NULL } from '../util'
import { formatUri } from './normalizeUri'
import { type UriSegment, parseUri } from './parseUri'
export const parents = (uri: UriSegment): string[] => {
  const segments = parseUri(uri)
  const result: string[] = []
  for (let i = segments.length - 2; i >= 0; --i) {
    const current = formatUri(segments.slice(0, i + 1))
    result.push(current)
  }
  return result
}

export const parent = (uri: UriSegment): string | null => {
  const segments = parseUri(uri)
  if (segments.length < 2) return NULL
  return formatUri(segments.slice(0, -1))
}
