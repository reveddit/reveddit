import React from 'react'
import { useGlobalStore } from 'state'
import { replaceAmpGTLT, escapeRegExp } from 'utils'
import { usePageType } from 'contexts/page'

// A click shows only what has the same flair
const Flair = ({ field, filter, ...item }) => {
  const { resetFilters } = useGlobalStore()
  const page_type = usePageType()
  if (!item[field]) {
    return null
  }
  const text = replaceAmpGTLT(item[field])
  const sameText = `"^${escapeRegExp(text).replace(/"/g, '.')}$"`
  return (
    <button
      type="button"
      className="flair"
      title="Show only what has this flair"
      onClick={() => resetFilters(page_type, { [filter]: sameText })}
    >
      {text}
    </button>
  )
}

export default Flair
