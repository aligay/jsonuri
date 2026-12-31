import { THE_PARAMETER_IS_ILLEGAL, UNDEFINED, showError } from '../util'
import { isAncestor } from './writePath'
import { parseUri } from './parseUri'
import get from './get'
import set from './set'

export default <T = any>(
  data: T,
  uriA: string | number,
  uriB: string | number,
): T => {
  if (!data) return data
  const a = parseUri(uriA)
  const b = parseUri(uriB)
  if (isAncestor(a, b) || isAncestor(b, a))
    throw new Error('Cannot swap an ancestor with a descendant')
  const dataA = get(data, uriA)
  const dataB = get(data, uriB)

  if (dataA === UNDEFINED) {
    // null 会移动
    showError(THE_PARAMETER_IS_ILLEGAL)
    return data
  }

  set(data, uriB, dataA)
  set(data, uriA, dataB)

  return data
}
