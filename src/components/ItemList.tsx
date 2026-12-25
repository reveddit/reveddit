import React from 'react'
import { useGlobalStore, removedFilter_types } from 'state'
import { usePageType } from 'contexts/page'
import { useIsMobile } from 'hooks/mobile'
import { Listing } from 'data_processing/listing'
import { FindWords } from 'components/filters'
import { Headline } from 'components/Headline'
import { Icon } from 'components/ui/Icon'
import Post from 'components/common/Post'
import Comment from 'components/comment/Comment'

// What a page with a list of posts and comments is made of: a headline with
// the number that was removed, the filters, a line or two about them, and the
// items

export interface Nouns {
  one: string
  many: string
}

const removedOnly = state => state.removedFilter === removedFilter_types.removed

// "3 of 24 were removed"
export const getFound = (
  { numRemoved, numMatching }: Listing,
  numItems: number,
  nouns?: Nouns
) => {
  const things = nouns ? ` ${nouns.many}` : ''
  if (!numMatching) {
    return `None of the ${numItems}${things} match`
  }
  if (numMatching === 1) {
    const thing = nouns ? `This ${nouns.one}` : 'This'
    return numRemoved ? `${thing} was removed` : `${thing} wasn't removed`
  }
  if (!numRemoved) {
    return `None of the ${numMatching}${things} were removed`
  }
  if (numRemoved === numMatching) {
    return `All ${numMatching}${things} were removed`
  }
  const verb = numRemoved === 1 ? 'was' : 'were'
  return `${numRemoved} of ${numMatching}${things} ${verb} removed`
}

// Beside the headline: the removed ones, or all of them
export const ShowAll = ({ listing }: { listing: Listing }) => {
  const { state, removedFilter_update } = useGlobalStore()
  const page_type = usePageType()
  const { removed, all } = removedFilter_types
  const showsAll = state.removedFilter === all
  const { numRemoved, numMatching } = listing
  if (!showsAll && numRemoved === numMatching) {
    return null
  }
  return (
    <button
      type="button"
      className="btn small check-button"
      role="checkbox"
      aria-checked={showsAll}
      onClick={() => removedFilter_update(showsAll ? removed : all, page_type)}
    >
      <span className="box">
        <Icon name="check" />
      </span>
      Show all {numMatching}
    </button>
  )
}

export const ListHeadline = ({
  who,
  facts = [],
  listing,
  found = '',
  canShowAll = true,
  copy = null,
}: {
  who?: React.ReactNode
  facts?: React.ReactNode[]
  listing: Listing
  // where "3 of 24 were removed" isn't what there is to say
  found?: string
  canShowAll?: boolean
  copy?: React.ReactNode
}) => {
  const { items } = useGlobalStore().state
  const isMobile = useIsMobile()
  return (
    <Headline
      who={who}
      facts={facts}
      beside={canShowAll && <ShowAll listing={listing} />}
      side={
        <>
          {!isMobile && <FindWords />}
          {copy}
        </>
      }
    >
      {found || getFound(listing, items.length)}
    </Headline>
  )
}

export const SavedFiltersLine = () => {
  const { savedFiltersAreOn, stopUsingSavedFilters } = useGlobalStore()
  const page_type = usePageType()
  if (!savedFiltersAreOn(page_type)) {
    return null
  }
  return (
    <div className="note-line">
      <Icon name="filter" small />
      <span>
        Your saved filters are on.{' '}
        <button
          type="button"
          className="link-button"
          onClick={() => stopUsingSavedFilters(page_type)}
        >
          Stop using them
        </button>
      </span>
    </div>
  )
}

// Among the removed ones stand the first of those that are only harder to see.
// This line says so, and shows the rest of them.
export const HarderLine = ({
  listing,
  showsAllHarder,
  setShowsAllHarder,
  search = null,
}: {
  listing: Listing
  showsAllHarder: boolean
  setShowsAllHarder: (showsAll: boolean) => void
  // finds more of them
  search?: React.ReactNode
}) => {
  const { state } = useGlobalStore()
  const { numHarder, numHarderShown } = listing
  const left = numHarder - numHarderShown
  const isListOfRemoved =
    removedOnly(state) &&
    !Object.keys(state.removedByFilter).length &&
    !Object.keys(state.tagsFilter).length
  if (!isListOfRemoved || (!numHarder && !search)) {
    return null
  }
  return (
    <div className="note-line harder">
      <Icon name="harder" />
      <span>
        {numHarder > 0 && (
          <>
            Also here: {left ? `${numHarderShown} of ${numHarder}` : numHarder}{' '}
            that {numHarder === 1 ? "isn't" : "aren't"} removed, only harder to
            see.{' '}
            {(left > 0 || showsAllHarder) && (
              <button
                type="button"
                className="link-button"
                onClick={() => setShowsAllHarder(!showsAllHarder)}
              >
                {showsAllHarder ? 'Show fewer' : `Show the other ${left}`}
              </button>
            )}
          </>
        )}
        {search}
      </span>
    </div>
  )
}

// Says what hides the rest, when nothing is left to show
const NothingMatches = ({ listing }: { listing: Listing }) => {
  const { state, removedFilter_update, clearFilters } = useGlobalStore()
  const page_type = usePageType()
  const { items, keywords, removedByFilter } = state
  const { numMatching } = listing
  const numTotal = items.length
  const words = String(keywords ?? '').trim()
  // reasons chosen in "What happened" show whatever they name, removed or not
  const numOthers =
    removedOnly(state) && !Object.keys(removedByFilter).length ? numMatching : 0
  const isFiltered = numMatching < numTotal
  const clear = (
    <button
      type="button"
      className="btn"
      onClick={() => clearFilters(page_type)}
    >
      Clear the filters
    </button>
  )
  if (!numOthers) {
    return (
      <div className="empty">
        <b>
          {words && !numMatching
            ? `No item has "${words}" in it`
            : 'Nothing matches these filters'}
        </b>
        {numTotal === 1 ? 'One item is' : `${numTotal} items are`} loaded.
        <br />
        {clear}
      </div>
    )
  }
  return (
    <div className="empty">
      <b>
        {!isFiltered
          ? 'This list shows only what was removed'
          : words
            ? `No removed item has "${words}" in it`
            : 'Nothing removed matches these filters'}
      </b>
      {isFiltered && (
        <>
          {numOthers} of all {numTotal} {numOthers === 1 ? 'does' : 'do'}.
          <br />
        </>
      )}
      <button
        type="button"
        className="btn main"
        onClick={() => removedFilter_update(removedFilter_types.all, page_type)}
      >
        {!isFiltered
          ? `Show all ${numTotal}`
          : numOthers === 1
            ? 'Show it'
            : `Show those ${numOthers}`}
      </button>
      {isFiltered && clear}
    </div>
  )
}

const isPost = item => item.name.slice(0, 2) === 't3'

export const ItemList = ({
  listing,
  itemProps = {},
}: {
  listing: Listing
  itemProps?: Record<string, any>
}) => {
  const { items } = useGlobalStore().state
  return (
    <>
      {/* The extension waits for this, then notes which items it lists as
          removed (its content-revddit.ts) */}
      <span id="numItemsLoaded" data-numitemsloaded={items.length} hidden />
      {listing.shownItems.map(item =>
        isPost(item) ? (
          <Post key={item.name} {...itemProps} {...item} />
        ) : (
          <Comment key={item.name} {...itemProps} {...item} />
        )
      )}
      {!listing.shownItems.length && <NothingMatches listing={listing} />}
    </>
  )
}

export default ItemList
