import React from 'react'
import { NewWindowLink } from 'components/ui/Links'
import { HelpButton } from 'components/ui/Modals'
import { toDay } from './dates'

export const KARMA_TITLE = 'How much of the karma was removed'

// The "?" beside the graph and beside each percentage
export const KarmaHelp = ({ isPosts = false, newest = 0 }) => {
  const kind = isPosts ? 'post' : 'comment'
  return (
    <HelpButton
      title={KARMA_TITLE}
      content={
        <>
          <p>
            The percentage is how much of a subreddit's karma was on {kind}s
            that got removed.
          </p>
          <p>
            For example, if 1,000 {kind}s have 20,000 karma between them, and
            the removed ones have 10,000 of that, then 50% of the karma was
            removed.
          </p>
          <p>
            <b>What the list shows</b>
          </p>
          <p>
            This site's records go through a subreddit's {kind}s about 1,000 at
            a time, or month by month in a small one. The list shows the removed{' '}
            {kind} with the most karma from each group, and the percentage for
            the whole group.
          </p>
          <p>
            <b>What the karma graph shows</b>
          </p>
          <p>
            The same percentages as a line, from the oldest to the newest. Where
            it's high, more of the karma was removed. Point at it or tap it to
            see the {kind} from that time.
          </p>
          <p>
            <b>How recent is this?</b>
          </p>
          <p>
            {newest > 0
              ? `The newest one on record here is from ${toDay(newest)}.`
              : `Sort by New to see the most recent ${kind}s on record.`}{' '}
            The code that made the records is at{' '}
            <NewWindowLink href="https://github.com/reveddit/ragger">
              github.com/reveddit/ragger
            </NewWindowLink>
            .
          </p>
        </>
      }
    />
  )
}

export default KarmaHelp
