import React from 'react'
import { create_qparams } from 'state'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'

// The start of an address, without a name: /u/, /r/ or /comments/

export const LookUpUser = () => (
  <EmptyBox
    icon="person"
    title="Look up a user"
    actions={<LookUp prefix="u/" autoFocus loadsAll />}
  >
    <p>
      See which of their posts were removed. On your own page, also comments.
    </p>
  </EmptyBox>
)

export const LookUpSubreddit = ({ is_comments_page = false }) => {
  const wantsHistory = ['top', 'history'].includes(
    create_qparams().get('contentType')
  )
  return (
    <EmptyBox
      icon="subreddit"
      title="Look up a subreddit"
      actions={
        <LookUp
          prefix="r/"
          subredditPage={
            is_comments_page ? 'comments' : wantsHistory ? 'history' : ''
          }
          autoFocus
        />
      }
    >
      <p>See what its moderators removed, where their log is public.</p>
    </EmptyBox>
  )
}

export default LookUpUser
