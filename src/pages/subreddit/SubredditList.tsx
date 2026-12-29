import React from 'react'
import { getTimeSpan, now } from 'utils'
import { PublicLogKind } from 'api/common'
import { Listing, itemIsRemoved } from 'data_processing/listing'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import {
  HarderLine,
  ItemList,
  ListHeadline,
  SavedFiltersLine,
} from 'components/ItemList'
import { Nouns, getFound, noneMatch } from 'components/found'
import { CopyLink } from 'components/CopyLink'
import { EmptyBox, Loading } from 'components/LoadState'
import { HistoryLink } from 'components/HistoryLink'
import { LookUp } from 'components/LookUp'
import { Problem } from 'components/Problem'
import { SubredditProblem } from 'components/SubredditProblem'
import { Icon } from 'components/ui/Icon'
import { NewWindowLink } from 'components/ui/Links'

// What a subreddit removed, posts or comments. It comes from the subreddit's
// moderators' log, where that is public. Most aren't.

const KINDS: Record<
  'posts' | 'comments',
  { nouns: Nouns; other: string; otherPath: string }
> = {
  posts: {
    nouns: { one: 'post', many: 'posts' },
    other: 'comments',
    otherPath: 'comments/',
  },
  comments: {
    nouns: { one: 'comment', many: 'comments' },
    other: 'posts',
    otherPath: '',
  },
}

// A thread loads with or without a log. The field to paste its link in stands
// below this line.
const AnyThread = () => {
  const isRunning = useExtensionStatus() === 'running'
  return (
    <p>
      {isRunning ? 'Any' : 'With the free extension, any'} of its threads. Paste
      a link and see where comments were removed:
    </p>
  )
}

// Why this site has no log of a subreddit to list from
const NO_LOG_TITLES: Record<Exclude<PublicLogKind, 'read'>, string> = {
  none: "This subreddit doesn't publish what it removes",
  elsewhere: "This site can't read this subreddit's log",
  gone: "This subreddit's log is no longer public",
}

const WhyNoLog = ({ subreddit, kind }) => {
  switch (kind) {
    case 'elsewhere':
      return (
        <p>
          Its moderators made their log public through{' '}
          <NewWindowLink reddit="/user/modlogs/">u/modlogs</NewWindowLink>. This
          site no longer gets an answer from there, so it can't list what they
          removed.
        </p>
      )
    case 'gone':
      return (
        <p>
          The moderators of r/{subreddit} shared their log, so this site could
          list what they removed. Reddit no longer shows that log.
        </p>
      )
  }
  return (
    <p>
      Some subreddits make their moderators' log public, and this site lists
      what they removed. This one doesn't.
    </p>
  )
}

const NoPublicLog = ({ subreddit, kind }) => (
  <EmptyBox
    who={`r/${subreddit}`}
    icon="subreddit"
    title={NO_LOG_TITLES[kind]}
    actions={<LookUp />}
  >
    <WhyNoLog subreddit={subreddit} kind={kind} />
    <p className="still-works">What still works here:</p>
    <p>
      <HistoryLink subreddit={subreddit}>
        Its most upvoted removed comments
      </HistoryLink>
    </p>
    <AnyThread />
  </EmptyBox>
)

export const Over18 = ({ subreddit }) => (
  <EmptyBox
    who={`r/${subreddit}`}
    icon="hidden"
    title="This subreddit is marked 18+"
    actions={<LookUp />}
  >
    <p>This site doesn't list what was removed from those.</p>
    <p className="still-works">What still works here:</p>
    <AnyThread />
  </EmptyBox>
)

const EmptyLog = ({ subreddit, kind }) => {
  const { nouns, other, otherPath } = KINDS[kind]
  return (
    <EmptyBox
      who={`r/${subreddit}`}
      icon={kind === 'posts' ? 'subreddit' : 'bubble'}
      title={`No removed ${nouns.many} in its log`}
      actions={
        <a className="btn" href={`/v/${subreddit}/${otherPath}`}>
          Look for removed {other}
        </a>
      }
    >
      <p>
        The moderators of r/{subreddit} made their log public. Right now it has
        no removed {nouns.many}.
      </p>
    </EmptyBox>
  )
}

// Made from the log alone: all of these were removed, which is why the log has
// them. So the headline only counts.
const getFoundInLog = (
  { shownItems }: Listing,
  numItems: number,
  { one, many }: Nouns
) => {
  const numShown = shownItems.length
  if (numShown === numItems) {
    return `${numItems} removed ${numItems === 1 ? one : many}`
  }
  if (!numShown) {
    return noneMatch(numItems, `removed ${many}`)
  }
  return `${numShown} of ${numItems} removed ${many} match`
}

// The log goes by when something was removed, not by when it was written
const getTimeCovered = items =>
  `The last ${getTimeSpan(
    now -
      Math.min(
        ...items.map(
          ({ modlog, created_utc }) => modlog?.created_utc || created_utc
        )
      )
  )}`

export const SubredditList = ({
  kind,
  match,
  global,
  listing,
  filters,
  showsAllHarder,
  setShowsAllHarder,
}) => {
  const { items, loading, loadProblem, publicLog, over18 } = global.state
  const { nouns } = KINDS[kind]
  // as Reddit writes it, once that is known
  const subreddit = items[0]?.subreddit || match.params.subreddit
  const who = `r/${subreddit}`

  // Reddit has no say in whether the log is public, so that doesn't wait for it
  const hasNoLog = Boolean(publicLog) && publicLog !== 'read'
  if (loading && !items.length && !hasNoLog) {
    return <Loading who={who} filters={filters} />
  }
  if (!items.length) {
    if (loadProblem?.reason) {
      return (
        <SubredditProblem subreddit={subreddit} reason={loadProblem.reason} />
      )
    }
    if (loadProblem) {
      return <Problem who={who} />
    }
  }
  // what is left of an 18+ subreddit's log can be all that was approved again
  if (over18 && !items.some(itemIsRemoved)) {
    return <Over18 subreddit={subreddit} />
  }
  if (!items.length) {
    return publicLog === 'read' ? (
      <EmptyLog subreddit={subreddit} kind={kind} />
    ) : (
      <NoPublicLog subreddit={subreddit} kind={publicLog || 'none'} />
    )
  }

  const isFromLog = items.some(({ only_in_log }) => only_in_log)
  return (
    <>
      <ListHeadline
        who={who}
        facts={[getTimeCovered(items)]}
        listing={listing}
        found={
          isFromLog
            ? getFoundInLog(listing, items.length, nouns)
            : getFound(listing, items.length, nouns)
        }
        canShowAll={!isFromLog}
        copy={<CopyLink />}
      />
      {filters}
      <SavedFiltersLine />
      {isFromLog && (
        <div className="note-line">
          <Icon name="info" small />
          <span>
            From the moderators' public log. It says when something was removed,
            not whether it was approved again later.
          </span>
        </div>
      )}
      {over18 && (
        <div className="note-line">
          <Icon name="info" small />
          <span>
            This subreddit is marked 18+, so this site leaves out some of what
            was removed.
          </span>
        </div>
      )}
      <HarderLine
        listing={listing}
        showsAllHarder={showsAllHarder}
        setShowsAllHarder={setShowsAllHarder}
      />
      <ItemList listing={listing} />
      <p className="end-line">
        That is as far back as this site reads the moderators' log.
      </p>
    </>
  )
}

export default SubredditList
