import React, { useEffect, useRef } from 'react'
import { loadMoreUserItems } from 'data_processing/user'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { SimpleURLSearchParams } from 'utils'
import { Listing } from 'data_processing/listing'
import { count } from 'components/found'
import { getTrouble } from 'components/Problem'

const wantAllInAddress = () => {
  const params = new SimpleURLSearchParams(window.location.search)
  const search = params.set('all', 'true').toString()
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + search + window.location.hash
  )
}

const hasLostFocus = () =>
  !document.activeElement || document.activeElement === document.body

const LoadAll = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="btn small" onClick={onClick}>
    Load all
  </button>
)

// Under the last item: whether there is more, and what loads it
export const EndOfList = ({
  user,
  kind,
  global,
  listing,
}: {
  user: string
  kind: string
  global: any
  listing: Listing
}) => {
  const { items, loading, loadProblem, error, userNext, all, show } =
    global.state
  const { sort, after, before } = global.state
  // once it runs again, there is something else to say about what failed
  useExtensionStatus()
  const root = useRef<HTMLDivElement>(null)
  // how many there were when a button here was pressed
  const numBefore = useRef<number | null>(null)
  const isNewest = sort === 'new' && !after && !before
  const older = sort === 'new' ? 'older ones' : 'more'

  // The button is gone while its page loads. Whoever goes from one thing to
  // the next with the keyboard goes on at the first of the new items.
  useEffect(() => {
    if (loading || numBefore.current === null) return
    const start = numBefore.current
    numBefore.current = null
    if (!hasLostFocus()) return
    const firstNew = listing.shownItems.find(
      item => item.rev_position >= start && document.getElementById(item.name)
    )
    const next: HTMLElement =
      (!error && firstNew && document.getElementById(firstNew.name)) ||
      root.current?.querySelector('button')
    if (!next) return
    if (next.tagName !== 'BUTTON') {
      next.tabIndex = -1
    }
    next.focus({ preventScroll: true })
  }, [loading])

  if (show) {
    return null
  }

  const load = (wantsAll = false) => {
    numBefore.current = items.length
    if (wantsAll) {
      wantAllInAddress()
    }
    loadMoreUserItems(user, kind, global, wantsAll)
  }
  // The page that is on its way goes on with the rest then
  const loadAllAfterThis = () => {
    numBefore.current ??= items.length
    wantAllInAddress()
    global.setState({ all: true })
  }

  if (loading) {
    return (
      <div className="end-line" ref={root}>
        <p className="busy" role="status">
          <span className="spinner small" />
          Loading {older}, {count(items.length)} so far
        </p>
        {!all && (
          <div className="actions">
            <LoadAll onClick={loadAllAfterThis} />
          </div>
        )}
      </div>
    )
  }
  if (error) {
    const { title, words } = getTrouble(loadProblem?.message)
    return (
      <div className="end-line" ref={root} role="alert">
        <p>
          Couldn't load {older}. {title}. {words}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => load(all)}
          >
            Try again
          </button>
        </p>
      </div>
    )
  }
  const loaded = `${count(items.length)} ${isNewest ? 'newest ' : ''}${
    items.length === 1 ? 'item' : 'items'
  }`
  if (!userNext) {
    return (
      <div className="end-line" ref={root}>
        {items.length === 1
          ? 'That is all there is.'
          : `That is all of the ${loaded}.`}
      </div>
    )
  }
  return (
    <div className="end-line" ref={root}>
      {loaded} loaded.
      <div className="actions">
        <button type="button" className="btn small" onClick={() => load()}>
          Load {older}
        </button>
        <LoadAll onClick={() => load(true)} />
      </div>
    </div>
  )
}

export default EndOfList
