import React from 'react'
import { PATH_STR_SUB } from 'utils'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { NewWindowLink } from 'components/ui/Links'
import { IconName } from 'components/ui/Icon'

// Why Reddit doesn't show a subreddit, as far as its answer says. The reasons
// come from getLoadProblem (RevdditFetcher.tsx).

const REASONS: Record<
  string,
  { icon: IconName; title: string; words: React.ReactNode }
> = {
  private: {
    icon: 'shield',
    title: 'This subreddit is private',
    words: 'Only its members can see it.',
  },
  banned: {
    icon: 'cross',
    title: 'Reddit banned this subreddit',
    words: '',
  },
  quarantined: {
    icon: 'warn',
    title: 'Reddit quarantined this subreddit',
    words:
      "This site can't list it. On Reddit you can open it after a warning.",
  },
  forbidden: {
    icon: 'shield',
    title: "Reddit doesn't show this subreddit",
    words: 'It may be private, banned or quarantined.',
  },
}

export const getHistoryPath = (subreddit: string) =>
  `${PATH_STR_SUB}/${subreddit}/history/`

export const SubredditProblem = ({
  subreddit,
  reason,
}: {
  subreddit: string
  reason: string
}) => {
  const who = `r/${subreddit}`
  if (reason === 'no_subreddit') {
    return (
      <EmptyBox
        who={who}
        icon="search"
        title="No subreddit has this name"
        actions={<LookUp prefix="r/" startsWith={subreddit} />}
      >
        <p>Check the spelling.</p>
      </EmptyBox>
    )
  }
  const { icon, title, words } = REASONS[reason] || REASONS.forbidden
  return (
    <EmptyBox
      who={who}
      icon={icon}
      title={title}
      actions={
        <NewWindowLink reddit={`/r/${subreddit}/`} className="btn">
          Open on Reddit
        </NewWindowLink>
      }
    >
      {words && <p>{words}</p>}
      <p>
        Its{' '}
        <a href={getHistoryPath(subreddit)}>most upvoted removed comments</a>,
        up to June 2021, may still be here.
      </p>
    </EmptyBox>
  )
}

export default SubredditProblem
