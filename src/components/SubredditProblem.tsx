import React from 'react'
import { EmptyBox } from 'components/LoadState'
import { HistoryLink } from 'components/HistoryLink'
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
  // all that is known is that it refused
  forbidden: {
    icon: 'shield',
    title: 'Reddit refused to show this subreddit',
    words:
      "It may be private or quarantined. If you see this for every subreddit, Reddit is refusing this site's requests.",
  },
}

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
        title="Reddit shows no subreddit with this name"
        actions={<LookUp prefix="r/" startsWith={subreddit} />}
      >
        <p>
          Check the spelling. Reddit gives the same answer for one that it
          banned. In that case its <HistoryLink subreddit={subreddit} />, may
          still be here. If you see this for every subreddit, Reddit is refusing
          this site's requests.
        </p>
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
        Its <HistoryLink subreddit={subreddit} />, may still be here.
      </p>
    </EmptyBox>
  )
}

export default SubredditProblem
