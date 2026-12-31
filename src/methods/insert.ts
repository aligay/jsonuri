import {
  DIRECTION_REQUIRED,
  type Direction,
  MUST_BE_ARRAY,
  THE_PARAMETER_IS_ILLEGAL,
  insertValue,
  isArray,
  showError,
  toString,
} from '../util'
import { locate } from './writePath'

export default (
  data: any,
  uri: string | number,
  value: any,
  direction: Direction = 'before',
): void => {
  uri = toString(uri)
  if (!data) {
    showError(THE_PARAMETER_IS_ILLEGAL)
    return
  }
  if (!direction) throw new Error(DIRECTION_REQUIRED)

  const { parent, key } = locate(data, uri)
  if (!isArray(parent)) throw new Error(`insert node ${MUST_BE_ARRAY}`)
  insertValue(parent, Number(key), value, direction)
}
