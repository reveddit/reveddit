import React from 'react'
import { ALL_ACTIONS_META } from 'components/common/RemovedBy'
import { RedditOrLocalLink } from 'components/ui/Links'

export const ActionHelp = ({ meta }) => (
  <div>
    {meta.jsx_desc || meta.desc}{' '}
    {meta.reddit_link || meta.local_link ? (
      <RedditOrLocalLink reddit={meta.reddit_link} to={meta.local_link}>
        More info
      </RedditOrLocalLink>
    ) : (
      meta.jsx_link
    )}
  </div>
)

export const AllActionsHelp = () => (
  <>
    {Object.entries(ALL_ACTIONS_META).map(([key, meta]) => (
      <React.Fragment key={key}>
        <h3>{meta.filter_text}</h3>
        <ActionHelp meta={meta} />
      </React.Fragment>
    ))}
  </>
)
