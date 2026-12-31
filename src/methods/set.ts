import {
  NULL,
  isArray,
  THE_PARAMETER_IS_ILLEGAL,
  isComplexPath,
  setValue,
  showError,
  toString,
} from '../util'
import { isArrayIndex } from './writePath'
import { parseUri } from './parseUri'

/**
 * Returns true, if given key is included in the blacklisted
 * keys.
 * @param key key for check, string.
 */
const isPrototypePolluted = (key: string): boolean =>
  ['__proto__', 'prototype', 'constructor'].includes(key)

export default <T = any>(
  data: T,
  uri: string | number,
  value: any,
): undefined => {
  uri = toString(uri)

  if (!(data && uri)) return showError(THE_PARAMETER_IS_ILLEGAL) as any

  if (!isComplexPath(uri)) {
    if (isArray(data) && uri !== 'length' && !isArrayIndex(uri)) return
    setValue(data, uri, value)
    return
  }

  const keys = parseUri(uri)

  for (let i = 0, len = keys.length; i < len; i++) {
    const key = keys[i]

    if (isPrototypePolluted(key)) continue

    const last = i === len - 1
    if (isArray(data) && !(last && key === 'length') && !isArrayIndex(key))
      return
    if (last) return setValue(data, key, value)
    if ((data as any)[key] == NULL) setValue(data, key, {})
    data = (data as any)[key]
  }
}
