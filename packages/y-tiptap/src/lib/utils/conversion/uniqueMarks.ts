import { setIfUndefined } from 'lib0/map'
import type { Mark } from 'prosemirror-model'
import type { ProsemirrorJSONMark } from '../../../types/ProsemirrorJSONNode.js'
import { isObject } from '../reconciliation/isObject.js'

const attributeKey = (value: unknown): string => {
  if (!isObject(value)) return String(value)
  if (Array.isArray(value)) return `[${value.map(attributeKey).join(',')}]`

  return Object.keys(value)
    .sort()
    .map(key => `${key}:${attributeKey(value[key])}`)
    .join(',')
}

export const uniqueMarks = <T extends Mark | ProsemirrorJSONMark>(
  marks: T[],
  equal: (left: T, right: T) => boolean,
) => {
  if (marks.length < 2) return marks
  if (marks.length === 2) return equal(marks[0], marks[1]) ? [marks[0]] : marks

  const buckets = new Map<string, T[]>()
  return marks.filter(mark => {
    const type = typeof mark.type === 'string' ? mark.type : mark.type.name
    const key = `${type}:${attributeKey(mark.attrs)}`
    const candidates = setIfUndefined(buckets, key, (): T[] => [])
    // Different values can share a key. Only drop exact matches.
    if (candidates.some(candidate => equal(mark, candidate))) return false
    candidates.push(mark)
    return true
  })
}
