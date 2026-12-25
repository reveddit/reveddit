import React from 'react'
import { CopyLink } from 'components/CopyLink'
import { isPostID } from 'utils'
import { getTransportStatus } from 'api/reddit/status'
import { ItemList, ListHeadline, SavedFiltersLine } from 'components/ItemList'
import { EmptyBox, Loading } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { FROM_PUSHSHIFT, NoLongerAvailable } from 'components/NoLongerAvailable'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { NewWindowLink } from 'components/ui/Links'

// Look-ups that aren't about one subreddit or one person: posts and comments by
// their number (/info?id=t3_abc), posts by what they link to (/info?url=), a
// thread's other discussions, and the search

const decode = (text = '') => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

const withoutProtocol = (address: string) =>
  address.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

// The number of a post is enough to find its thread
const ThreadsByNumber = ({ ids }: { ids: string[] }) => {
  const posts = ids.filter(isPostID)
  if (!posts.length) {
    return null
  }
  return (
    <>
      <p className="still-works">
        {posts.length === 1 ? 'Its thread' : 'Their threads'} may still open:
      </p>
      <p>
        {posts.map((name, i) => {
          const id = name.slice(3)
          return (
            <React.Fragment key={id}>
              {i > 0 && ', '}
              <a href={`/${id}/`}>{id}</a>
            </React.Fragment>
          )
        })}
      </p>
    </>
  )
}

const ByNumber = ({ ids }: { ids: string[] }) => (
  <NoLongerAvailable worksWithKey>
    <p>
      It showed{' '}
      {ids.length === 1 ? 'one post or comment' : 'posts and comments'} by
      number. Reddit no longer lets this site look them up that way.
    </p>
    <ThreadsByNumber ids={ids} />
  </NoLongerAvailable>
)

const OtherDiscussions = ({ subreddit = '', threadID }) => (
  <NoLongerAvailable who={subreddit && `r/${subreddit}`} worksWithKey>
    <p>
      It listed other posts with the same link. Reddit no longer gives this site
      what it needs to find them.
    </p>
    <p>
      <a href={`/${threadID}/`}>The thread itself</a>, or{' '}
      <NewWindowLink reddit={`/duplicates/${threadID}/`}>
        Reddit's own list
      </NewWindowLink>
      , without the removed ones.
    </p>
  </NoLongerAvailable>
)

const Search = ({ words }: { words: string }) => (
  <NoLongerAvailable title="This search is no longer available">
    <p>It found removed posts and comments by their words. {FROM_PUSHSHIFT}</p>
    {words && (
      <p>
        <NewWindowLink reddit={`/search/?q=${encodeURIComponent(words)}`}>
          Search Reddit
        </NewWindowLink>{' '}
        for "{words}". It finds only what is still up.
      </p>
    )}
  </NoLongerAvailable>
)

const NothingAsked = () => (
  <EmptyBox
    icon="search"
    title="What do you want to look up?"
    actions={<LookUp autoFocus />}
  >
    <p>
      Paste a link from Reddit to see where comments were removed, or any other
      link to see the posts about it.
    </p>
  </EmptyBox>
)

// The post in /info?url=https://www.reddit.com/r/x/comments/abc/
const getThreadID = (address: string) =>
  address.match(/\/comments\/([a-z0-9]+)/i)?.[1] || ''

const Info = ({ match, page_type, global, listing, filters }) => {
  const { items, loading, loadProblem, id, url, q } = global.state
  const { subreddit } = match.params
  const address = page_type === 'info' && url ? decode(url) : ''
  const threadID = match.params.threadID || getThreadID(address)
  const ids = id ? decode(id).replace(/ /g, '').split(',') : []
  const who = threadID
    ? subreddit && `r/${subreddit}`
    : withoutProtocol(address)

  if (page_type === 'info' && !window.location.search) {
    return <NothingAsked />
  }
  if (items.length) {
    return (
      <>
        <ListHeadline
          who={who || (threadID ? 'Other discussions' : 'Look-up')}
          facts={[
            threadID && who && 'Other discussions of a post',
            !threadID && address && 'Posts that link to it',
          ]}
          listing={listing}
          canShowAll={items.length > 1}
          copy={<CopyLink />}
        />
        {filters}
        <SavedFiltersLine />
        <ItemList listing={listing} />
      </>
    )
  }
  if (loading) {
    return <Loading who={who} filters={filters} />
  }
  if (page_type === 'search') {
    return <Search words={decode(q)} />
  }
  if (loadProblem) {
    // with a key that works, or for a link, it is worth another try
    const canWork =
      getTransportStatus('apikey') === 'ok' || (address && !threadID)
    if (canWork) {
      return <Problem who={who} />
    }
    return threadID ? (
      <OtherDiscussions subreddit={subreddit} threadID={threadID} />
    ) : (
      <ByNumber ids={ids} />
    )
  }
  return (
    <EmptyBox
      who={who}
      icon="search"
      title={
        address && !threadID
          ? 'No posts found that link to it'
          : threadID
            ? 'No other discussions found'
            : 'Nothing found'
      }
      actions={<LookUp />}
    >
      <p>
        {address || threadID
          ? "Removed posts are often missing from Reddit's search."
          : 'Reddit gave no answer for this one. Check the address.'}
      </p>
    </EmptyBox>
  )
}

export default withFetch(Info)
