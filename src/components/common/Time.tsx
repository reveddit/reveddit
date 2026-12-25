import React from 'react'
import { useGlobalStore } from 'state'
import { getPrettyDate, getPrettyTimeLength } from 'utils'
import { useSettings } from 'hooks/useSettings'
import { usePageType } from 'contexts/page'

const toDate = (seconds: number) => new Date(seconds * 1000)

// With the setting for it, a thread gives the time between a comment and what
// it replies to
const useTimeAfterParent = (created_utc, parent_id) => {
  const { itemsLookup, threadPost } = useGlobalStore().state
  const { showRelativeDatesInThreads } = useSettings()
  const page_type = usePageType()
  if (page_type !== 'thread' || !showRelativeDatesInThreads || !parent_id) {
    return ''
  }
  const parent =
    parent_id.slice(0, 2) === 't1'
      ? itemsLookup[parent_id.slice(3)]
      : threadPost
  return parent?.created_utc
    ? getPrettyTimeLength(created_utc - parent.created_utc)
    : ''
}

const Time = ({
  created_utc,
  edited = 0,
  parent_id = '',
  pretty = '',
  showDate = false,
  noAgo = false,
  prefix = '',
}: {
  created_utc: number
  edited?: number | boolean
  parent_id?: string
  pretty?: string
  showDate?: boolean
  noAgo?: boolean
  prefix?: string
}) => {
  const timeAfterParent = useTimeAfterParent(created_utc, parent_id)
  const date = toDate(created_utc || 0)
  let text = pretty || getPrettyDate(created_utc, noAgo)
  if (showDate) {
    text = date.toISOString().slice(0, 10).replace(/-/g, '/')
  } else if (timeAfterParent) {
    text = `${timeAfterParent} later (${text})`
  }
  return (
    <span className="time">
      <time dateTime={date.toISOString()} title={date.toString()}>
        {prefix}
        {text}
      </time>
      {/* Very old edits only say that there was one */}
      {typeof edited === 'number' && edited > 0 && (
        <span title={`Edited ${toDate(edited)}`}>
          , edited {getPrettyTimeLength(edited - created_utc)} after
        </span>
      )}
    </span>
  )
}

export default Time
