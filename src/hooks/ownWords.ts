import { useEffect, useRef, useState } from 'react'
import { textSaysRemoved } from 'utils'
import { OwnWords, getOwnWords } from 'api/reddit/ownWords'

// A post may have lost its title too, so any that was removed is asked about
const isWithoutWords = ({ body, removed, deleted }) =>
  removed && !deleted && (body === undefined || textSaysRemoved(body))

// By name, the words of the visitor's own removed comments in the thread shown
// here, and of its post if that is theirs. Each is asked about once, as it
// comes in.
export const useOwnWords = ({ threadPost, itemsLookup }) => {
  const [words, setWords] = useState<Record<string, OwnWords>>({})
  const asked = useRef(new Set<string>())
  useEffect(() => {
    const names = [threadPost, ...Object.values<any>(itemsLookup)]
      .filter(isWithoutWords)
      // some older archived comments have no name
      .map(({ name, id }) => name || `t1_${id}`)
      .filter(name => !asked.current.has(name))
    if (!names.length) {
      return
    }
    names.forEach(name => asked.current.add(name))
    getOwnWords(names).then(found => {
      if (Object.keys(found).length) {
        setWords(known => ({ ...known, ...found }))
      }
    })
  })
  return words
}
