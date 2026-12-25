import React from 'react'
import { NewWindowLink } from 'components/ui/Links'
import { HelpButton } from 'components/ui/Modals'
import { toDay } from './dates'

// The "?" beside a percentage
export const KarmaHelp = ({ newest = 0 }: { newest?: number }) => (
  <HelpButton
    title="How much karma was removed"
    content={
      <>
        <p>
          This page shows highly upvoted removed comments and posts of any
          subreddit. Each stands for a period of 1,000 comments or 1,000 posts.
          The percentage is the share of the karma in that period that was
          removed.
        </p>
        <p>
          <b>How is it calculated?</b>
        </p>
        <p>
          It is the summed score of the removed items in the period, divided by
          the summed score of all items in it. The one shown is the removed item
          with the highest score.
        </p>
        <p>
          For example, if 1,000 comments have a combined score of 20,000, and
          the removed ones among them have a combined score of 10,000, then 50%
          of the karma was removed. The one shown may have had a high score such
          as 7,000.
        </p>
        <p>
          <b>How up to date is this?</b>
        </p>
        <p>
          {newest > 0
            ? `The newest here is from ${toDay(newest)}.`
            : 'Sort by New to see the most recent ones.'}{' '}
          The code that made the data is at{' '}
          <NewWindowLink href="https://github.com/reveddit/ragger">
            github.com/reveddit/ragger
          </NewWindowLink>
          .
        </p>
      </>
    }
  />
)

export default KarmaHelp
