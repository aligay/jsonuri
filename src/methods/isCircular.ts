import { isObject } from '../util'

// check circular obj
const _isCircular = (obj: any, _seen: any[] = []): boolean => {
  if (!isObject(obj)) {
    return false
  }

  _seen.push(obj)

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const val = obj[key]
      if (isObject(val)) {
        if (~_seen.indexOf(val) || _isCircular(val, _seen.slice())) {
          return true
        }
      }
    }
  }

  return false
}

const isCircular = (obj: any): boolean => _isCircular(obj, [])

export default isCircular
