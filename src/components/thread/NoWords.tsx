import React from 'react'
import { validAuthor } from 'utils'
import { CopySearch } from 'data_processing/RestoreComment'

type Props = { author?: string } & Pick<
  CopySearch,
  'status' | 'isSearching' | 'mayStillCome'
>

// What stands where the words were, and how the search for them goes
const NoWords = ({ author, status, isSearching, mayStillCome }: Props) => {
  const notPublic = validAuthor(author)
    ? 'Its words are not public'
    : 'Its words and author are not public'
  // Two elements, so that a screen reader doesn't read out every removed
  // comment once the thread is there
  return mayStillCome ? (
    <span key="looking" className="no-words" data-later={notPublic}>
      Looking for its words and author
    </span>
  ) : (
    <span key="done" className="no-words" role="status">
      {isSearching && <span className="spinner small" />}
      {status || notPublic}
    </span>
  )
}

export default NoWords
