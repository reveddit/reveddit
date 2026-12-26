import React from 'react'
import { useGlobalStore } from 'state'
import { replaceAmpGTLT } from 'utils'
import { usePageType } from 'contexts/page'
import { getExactWords } from 'data_processing/listing'

// A click leaves only what has the same flair, on top of the filters that are
// on
const Flair = ({ field, filter, ...item }) => {
  const { selection_update } = useGlobalStore()
  const page_type = usePageType()
  if (!item[field]) {
    return null
  }
  const text = replaceAmpGTLT(item[field])
  return (
    <button
      type="button"
      className="flair"
      title="Show only what has this flair"
      onClick={() => selection_update(filter, getExactWords(text), page_type)}
    >
      {/* its direction is its own, and not that of the title it stands in */}
      <bdi>{text}</bdi>
    </button>
  )
}

export default Flair
