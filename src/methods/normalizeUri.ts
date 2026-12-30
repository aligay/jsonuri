import { parseUri, type UriSegment } from './parseUri'

export const formatUri = (keys: readonly string[]) =>
  keys.map((key) => key.replace(/\//g, '\\/')).join('/')

export const normalizeUri = (...path: UriSegment[]) => {
  return formatUri(parseUri(path as UriSegment))
}
