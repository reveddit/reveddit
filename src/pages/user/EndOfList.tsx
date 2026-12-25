import React from 'react'
import { loadMoreUserItems } from 'data_processing/user'
import { SimpleURLSearchParams } from 'utils'

// Under the last item: whether there is more, and what loads it
export const EndOfList = ({ user, kind, global }) => {
  const { items, loading, error, userNext, sort, after, before, show } =
    global.state
  const isNewest = sort === 'new' && !after && !before
  const older = sort === 'new' ? 'older ones' : 'more'
  const load = (all = false) => {
    if (all) {
      const params = new SimpleURLSearchParams(window.location.search)
      const search = params.set('all', 'true').toString()
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + search + window.location.hash
      )
    }
    loadMoreUserItems(user, kind, global, all)
  }
  if (show) {
    return null
  }
  if (loading) {
    return (
      <p className="end-line busy" role="status">
        <span className="spinner small" />
        Loading {older}, {items.length} so far
      </p>
    )
  }
  if (error) {
    return (
      <p className="end-line" role="alert">
        Couldn't load {older}.{' '}
        <button type="button" className="link-button" onClick={() => load()}>
          Try again
        </button>
      </p>
    )
  }
  const loaded = isNewest
    ? `${items.length} newest ${items.length === 1 ? 'item' : 'items'}`
    : `${items.length} ${items.length === 1 ? 'item' : 'items'}`
  if (!userNext) {
    return (
      <p className="end-line">
        {items.length === 1
          ? 'That is all there is.'
          : `That is all of the ${loaded}.`}
      </p>
    )
  }
  return (
    <p className="end-line">
      {loaded} loaded.
      <span className="actions">
        <button type="button" className="btn small" onClick={() => load()}>
          Load {older}
        </button>
        <button type="button" className="btn small" onClick={() => load(true)}>
          Load all
        </button>
      </span>
    </p>
  )
}

export default EndOfList
