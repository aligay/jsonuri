import {
  delValue,
  Direction,
  DIRECTION_REQUIRED,
  isArray,
  isObject,
  isString,
  showError,
  THE_PARAMETER_IS_ILLEGAL,
  toString,
} from '../util'
import get from './get'
import insert from './insert'
import { normalizeUri } from './normalizeUri'
import { parseUri } from './parseUri'
import rm from './rm'
import set from './set'

const formPathIsPartOfToParentPath = (from: string, to: string) => {
  const pathTo = parseUri(to)
  const pathFrom = parseUri(from)
  const parentPathTo = pathTo.slice(0, pathTo.length - 1)
  const parentPathForm = pathFrom.slice(0, pathTo.length - 1)

  if (pathTo.length > pathFrom.length) return false

  return parentPathTo.every((key, i) => key === parentPathForm[i])
}

export default (
  data: any,
  from: string | number,
  to: string | number,
  direction: Direction = 'before',
): void => {
  from = toString(from)
  to = toString(to)
  if (!(data && from && to && isString(from) && isString(to))) {
    showError(THE_PARAMETER_IS_ILLEGAL)
    return
  }
  if (from === to) return

  const DataTo = get(data, to)
  const dataFrom = get(data, from)

  const parentToPath = normalizeUri(to + '/..')
  const parentTo = parentToPath ? get(data, parentToPath) : data
  const fromIndex: number = +(parseUri(from).pop() ?? '')
  const toIndex: number = +(parseUri(to).pop() ?? '')

  if (isArray(parentTo)) {
    if (!direction) throw new Error(DIRECTION_REQUIRED)

    const isInSameArray =
      normalizeUri(from + '/..') === normalizeUri(to + '/..')

    if (isInSameArray) {
      insert(data, to, dataFrom, direction)
      delValue(parentTo, fromIndex + (toIndex > fromIndex ? 0 : 1))
      return
    }

    const isParentInSameArray = formPathIsPartOfToParentPath(from, to)

    if (isParentInSameArray) {
      const _fromIndex = +(
        parseUri(from).slice(0, parseUri(to).length).pop() ?? ''
      )
      if (toIndex < _fromIndex) {
        // 如果把 from 插入 to 位置后，改变了原来 from 的位置，则要先删除后添加
        rm(data, from)
        insert(data, to, dataFrom, direction)
        return
      }
    }

    insert(data, to, dataFrom, direction)
    rm(data, from)

    return
  }

  if (!isObject(DataTo)) {
    throw new Error(`'${to}': ${DataTo as string} is primitive values`)
  }

  set(data, to + '/' + from, dataFrom)
  rm(data, from)
}
