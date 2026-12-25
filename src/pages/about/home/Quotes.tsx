import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useGlobalStore } from 'state'
import { getWhatPeopleSay } from 'api/reveddit'
import Comment from 'components/comment/Comment'
import { Icon } from 'components/ui/Icon'
import staticWhatPeopleSay from 'data/what-people-say.json'
import { combinePushshiftAndRedditComments } from 'data_processing/comments'
import { setPostAndParentDataForComments } from 'data_processing/info'
import { itemIsRemovedOrDeleted, PATH_STR_SUB, PATH_STR_USER } from 'utils'

// Their addresses: /#say is all of them, /?i=3#say the fourth
const SECTION_ID = 'say'
const INDEX_PARAM = 'i'

const NUM_SHORT = 3
// These say it in a line or two. The last one stands in for one that is gone.
const SHORT_ONES = ['eq7b6sh', 'kymz2nw', 'f3ul663', 'ji5xkp6']
// These send people here to type in a name. Without the extension that no longer
// shows what was removed.
const OUT_OF_DATE = ['m10icki', 'mcn63he', 'mdaliik']

const getIndex = (search: string) =>
  Number(new URLSearchParams(search).get(INDEX_PARAM) || -1)

const toComments = ({ reddit, pushshift }): any[] => {
  const comments: any[] = Object.values(
    combinePushshiftAndRedditComments(
      pushshift.comments,
      reddit.comments,
      false
    )
  )
  setPostAndParentDataForComments(comments, reddit.parents_and_posts)
  return comments
    .filter(
      comment =>
        !itemIsRemovedOrDeleted(comment) && !OUT_OF_DATE.includes(comment.id)
    )
    .sort((a, b) => b.created_utc - a.created_utc)
    .map(comment => ({ ...comment, link_title: '' }))
}

// Those that came with the page, until the newest ones are here
const getStaticComments = () => {
  try {
    return toComments(staticWhatPeopleSay as any)
  } catch {
    return []
  }
}

const useComments = () => {
  const global = useGlobalStore()
  const [comments, setComments] = useState(getStaticComments)
  useEffect(() => {
    // A page loaded before this one loses its authors to those of the quotes,
    // so it has to load again
    global.setState({ storedPage: '' })
    getWhatPeopleSay()
      .then(({ authors = {}, reddit, pushshift, moderators }) => {
        setComments(toComments({ reddit, pushshift }))
        global.setState({
          authors: Object.fromEntries(
            Object.entries(authors).filter(
              ([, author]) => Object.keys(author).length
            )
          ),
          author_fullnames: { abc: 1 }, // dummy value to trigger loading data from authors dict
          moderators,
        })
      })
      .catch(() => {
        // those that came with the page stay
      })
  }, [])
  return comments
}

const ShortQuotes = ({ comments }) => {
  const shown = SHORT_ONES.map(id => comments.find(c => c.id === id))
    .filter(Boolean)
    .slice(0, NUM_SHORT)
  return (
    <div className="quotes">
      {shown.map(({ id, author, subreddit, body }) => (
        <figure key={id}>
          <blockquote>"{body.split('\n\n')[0]}"</blockquote>
          <figcaption>
            <a href={`${PATH_STR_USER}/${author}/`}>{author}</a> in{' '}
            <a href={`${PATH_STR_SUB}/${subreddit}/`}>r/{subreddit}</a>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export const Quotes = () => {
  const comments = useComments()
  const { hash, search } = useLocation()
  const navigate = useNavigate()
  const section = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const index = getIndex(search)
  const single = comments[index]
  const view = !hash.startsWith(`#${SECTION_ID}`)
    ? 'short'
    : single
      ? 'one'
      : 'all'

  const getAddress = ({ hash = SECTION_ID, index = '' }) => {
    const params = new URLSearchParams(search)
    params.delete(INDEX_PARAM)
    if (index) {
      params.set(INDEX_PARAM, index)
    }
    return { search: params.toString(), hash }
  }
  const step = (by: number) => {
    // The address is ahead of what is drawn when clicks come fast
    const next =
      (getIndex(window.location.search) + by + comments.length) %
      comments.length
    navigate(getAddress({ index: `${next}` }), { replace: true })
  }

  useEffect(() => {
    if (view !== 'short') {
      section.current.scrollIntoView()
    }
  }, [])

  // The link that changed the view is gone with the old one
  const lastView = useRef(view)
  useLayoutEffect(() => {
    if (lastView.current !== view) {
      lastView.current = view
      heading.current.focus({ preventScroll: true })
      if (heading.current.getBoundingClientRect().top < 0) {
        heading.current.scrollIntoView()
      }
    }
  }, [view])

  // The buttons stay under the pointer when the next one is shorter
  const [minHeight, setMinHeight] = useState(0)
  useLayoutEffect(() => {
    setMinHeight(height =>
      view === 'one' ? Math.max(height, section.current.offsetHeight) : 0
    )
  }, [view, index])

  const seeAll = (text: string) => (
    <Link replace to={getAddress({})}>
      {text}
    </Link>
  )
  const showFewer = (
    <Link replace to={getAddress({ hash: '' })}>
      Show fewer
    </Link>
  )
  return (
    <section
      id={SECTION_ID}
      ref={section}
      style={minHeight ? { minHeight } : undefined}
    >
      <h2 ref={heading} tabIndex={-1}>
        What people say
      </h2>
      {view === 'short' && (
        <>
          <ShortQuotes comments={comments} />
          <p className="more">{seeAll('See more of them')}</p>
        </>
      )}
      {view === 'one' && (
        <>
          <div className="steps">
            <button
              type="button"
              className="icon-button"
              aria-label="The one before"
              onClick={() => step(-1)}
            >
              <Icon name="left" />
            </button>
            <span role="status">
              {index + 1} of {comments.length}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label="The next one"
              onClick={() => step(1)}
            >
              <Icon name="right" />
            </button>
            {seeAll('See all')}
          </div>
          <Comment key={single.id} {...single} />
        </>
      )}
      {view === 'all' && (
        <>
          <p className="more first">
            {comments.length} comments {showFewer}
          </p>
          {comments.map(comment => (
            <Comment key={comment.id} {...comment} />
          ))}
          <p className="more">{showFewer}</p>
        </>
      )}
    </section>
  )
}

export default Quotes
