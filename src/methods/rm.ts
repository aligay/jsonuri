import { delValue, isComplexPath, NULL, toString } from '../util'
import get from './get'
import { parseUri } from './parseUri'

export default <T = any>(data: T, uri?: string | number): T => {
  if (uri == NULL) return data

  uri = toString(uri)
  if (!(data && uri)) return data
  if (!isComplexPath(uri)) {
    delValue(data, uri)
    return data
  }

  const keys = parseUri(uri)
  if (!keys.length) return data
  const parent = keys.length === 1 ? data : get(data, uri + '/..')
  if (parent == NULL) return data
  const key = keys[keys.length - 1]

  delValue(parent, key)
  return data
}
