import React, { useState } from 'react'
import {
  adjust_qparams_for_selection,
  create_qparams,
  useGlobalStore,
} from 'state'
import { PATH_STR_SUB, getTimeSpan, now } from 'utils'
import { toSeconds } from 'data_processing/aggregations'
import { useIsMobile } from 'hooks/mobile'
import { openPage } from 'hooks/useBackToClose'
import { CopyLink } from 'components/CopyLink'
import { FindWords } from 'components/filters'
import { Headline } from 'components/Headline'
import { SavedFiltersLine } from 'components/ItemList'
import { Bones, EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { Pages, clearPaginationParams } from 'components/Pagination'
import { Problem } from 'components/Problem'
import { withFetch } from 'components/RevdditFetcher'
import { Icon, IconName } from 'components/ui/Icon'
import { Menu } from 'components/ui/Menu'
import { Option } from 'components/ui/Option'
import { Over18 } from '../SubredditList'
import {
  describeRange,
  getChosenYear,
  getRange,
  getYears,
  toDay,
} from './dates'
import { HistoryCard } from './HistoryCard'
import { KarmaGraph } from './KarmaGraph'

// A subreddit's most upvoted removed comments or posts. They come from this
// site's own records, so the page works without Reddit and the extension.

const PAGE_TYPE = 'aggregations'
const YEAR = 365.25 * 86400
const SORTS = { top: 'Top', new: 'New' }
const SIZES = [25, 50, 100, 500, 1000]

// ---- addresses ----
// The site's server chooses, sorts and cuts the list, so every choice is a new
// page

const getAddress = (choices: Record<string, any>, keepsPlace = false) => {
  const params = create_qparams()
  if (!keepsPlace) {
    clearPaginationParams(params)
  }
  for (const [name, value] of Object.entries(choices)) {
    if (value) {
      adjust_qparams_for_selection(PAGE_TYPE, params, name, value)
    }
  }
  return window.location.pathname + params.toString()
}

const goTo = (choices: Record<string, any>, keepsPlace = false) =>
  openPage(getAddress(choices, keepsPlace))

// The server gives the first ones below a rate or a date. It can't give the
// ones just above it, so the only way back is to the start.
const getPages = state => {
  const { items, sort, n, before, after, rate_less, rate_more } = state
  const { rate_least, oldestTimestamp } = state
  const isFull = items.length >= n
  if (sort !== 'new') {
    const isFurther = Number(rate_less) !== rate_least
    return {
      back: rate_less || rate_more ? getAddress({ after, before }) : '',
      backText: 'Back to the top',
      next:
        isFull && isFurther
          ? getAddress({ after, before, rate_less: rate_least })
          : '',
      nextText: 'Next',
    }
  }
  const year = getChosenYear(after, before)
  const start = year ? getRange(year) : { after, before: undefined }
  return {
    back: before !== start.before ? getAddress(start) : '',
    backText: year ? `Back to the newest of ${year}` : 'Back to the newest',
    next: isFull ? getAddress({ after, before: oldestTimestamp - 1 }) : '',
    nextText: 'Older',
  }
}

// ---- the row above the list ----

const ChoiceMenu = ({
  icon,
  title,
  value,
  isSet,
  children,
}: {
  icon?: IconName
  title: string
  value: string
  isSet: boolean
  children: React.ReactNode | ((close) => React.ReactNode)
}) => (
  <Menu
    buttonClass={`menu-button ${isSet ? 'set' : ''}`}
    aria-label={`${title}: ${value}`}
    label={
      <>
        {icon && <Icon name={icon} className="sign" />}
        <span className="words">{value}</span>
        <Icon name="down" small />
      </>
    }
  >
    {children}
  </Menu>
)

const DateMenu = ({ type, state }) => {
  const { items, before, after, agg_most_recent_created_utc } = state
  const chosenYear = getChosenYear(after, before)
  const years = getYears(
    type,
    agg_most_recent_created_utc,
    items.map(({ last_created_utc }) => last_created_utc)
  )
  return (
    <ChoiceMenu
      title="Dates"
      value={describeRange(after, before)}
      isSet={Boolean(after || before)}
    >
      <Option checked={!after && !before} onClick={() => goTo({})}>
        Any date
      </Option>
      {years.map(year => (
        <Option
          key={year}
          checked={year === chosenYear}
          onClick={() => goTo(getRange(year))}
        >
          {year}
        </Option>
      ))}
    </ChoiceMenu>
  )
}

const Tools = ({ type, state, children = null }) => {
  const { before, after } = state
  const isMobile = useIsMobile()
  const sort = state.sort === 'new' ? 'new' : 'top'
  return (
    <div className="tools">
      <nav className="segments" aria-label="Comments or posts">
        {['comments', 'posts'].map(content => (
          <a
            key={content}
            href={getAddress({ content, before, after })}
            aria-current={content === type ? 'page' : undefined}
          >
            {content === 'posts' ? 'Posts' : 'Comments'}
          </a>
        ))}
      </nav>
      <ChoiceMenu
        icon="sort"
        title="Sort by"
        value={SORTS[sort]}
        isSet={sort !== 'top'}
      >
        {Object.keys(SORTS).map(name => (
          <Option
            key={name}
            checked={name === sort}
            onClick={() => goTo({ sort: name, before, after })}
          >
            {SORTS[name]}
          </Option>
        ))}
        <p className="about">
          Top starts with the times when the largest share of the karma was
          removed.
        </p>
      </ChoiceMenu>
      <DateMenu type={type} state={state} />
      {children}
      {isMobile && <FindWords />}
    </div>
  )
}

const SizeMenu = ({ n }: { n: number }) => (
  <ChoiceMenu title="On each page" value={`${n} per page`} isSet={false}>
    {SIZES.map(size => (
      <Option
        key={size}
        checked={size === n}
        onClick={() => goTo({ n: size }, true)}
      >
        {size.toLocaleString('en-US')}
      </Option>
    ))}
  </ChoiceMenu>
)

// ---- when there is nothing to list ----

const NothingOnRecord = ({ subreddit, type, state }) => {
  const { before, after, rate_less, rate_more } = state
  const other = type === 'posts' ? 'comments' : 'posts'
  const who = `r/${subreddit}`
  if (before || after || rate_less || rate_more) {
    return (
      <EmptyBox
        who={who}
        icon="search"
        title={
          before || after
            ? `No removed ${type} on record for these dates`
            : 'The list ends here'
        }
        actions={
          <a className="btn" href={getAddress({})}>
            {before || after ? 'Any date' : 'Back to the top'}
          </a>
        }
      >
        {(before || after) && (
          <p>You asked for this: {describeRange(after, before)}.</p>
        )}
      </EmptyBox>
    )
  }
  return (
    <EmptyBox
      who={who}
      icon="search"
      title={`No removed ${type} on record`}
      actions={
        <>
          <a className="btn" href={getAddress({ content: other })}>
            Look for removed {other}
          </a>
          <LookUp prefix="r/" startsWith={subreddit} subredditPage="history" />
        </>
      }
    >
      <p>
        This site's records of what was removed have no {type} from this
        subreddit. Check the spelling, or look for its {other}.
      </p>
    </EmptyBox>
  )
}

const NoWordsMatch = ({ type }) => {
  const { state, selection_update } = useGlobalStore()
  return (
    <div className="empty">
      <b>
        None of these {state.items.length} {type} has "{state.keywords}" in it
      </b>
      <button
        type="button"
        className="btn"
        onClick={() => selection_update('keywords', '', PAGE_TYPE)}
      >
        Clear the words
      </button>
    </div>
  )
}

// ---- the page ----

const HistoryHeadline = ({
  subreddit,
  type,
  newest = 0,
  isLoading = false,
}) => {
  const isMobile = useIsMobile()
  const years = Math.floor((now - newest) / YEAR)
  return (
    <Headline
      beside={
        <span className="about-history">
          Its most upvoted removed {type}
          {newest > 0 && (
            <>
              , up to{' '}
              <time
                dateTime={new Date(newest * 1000).toISOString()}
                title={toDay(newest)}
              >
                {years > 1 ? `${years} years` : getTimeSpan(now - newest)} ago
              </time>
            </>
          )}
          {isLoading && (
            <span className="loading" role="status">
              <span className="spinner small" />
              Loading
            </span>
          )}
        </span>
      }
      side={
        <>
          {!isMobile && <FindWords />}
          <CopyLink />
        </>
      }
    >
      <a href={`${PATH_STR_SUB}/${subreddit}/`}>r/{subreddit}</a>
    </Headline>
  )
}

const History = ({ match, global, listing }) => {
  const { subreddit } = match.params
  const state = {
    ...global.state,
    before: toSeconds(global.state.before),
    after: toSeconds(global.state.after),
  }
  const { items, loading, loadProblem, over18, content, keywords } = state
  const newest = state.agg_most_recent_created_utc || 0
  const type = content === 'posts' ? 'posts' : 'comments'
  const [showsGraph, setShowsGraph] = useState(false)
  if (loading && !items.length) {
    return (
      <>
        <HistoryHeadline subreddit={subreddit} type={type} isLoading />
        <div className="not-yet" inert>
          <Tools type={type} state={state} />
        </div>
        <Bones />
      </>
    )
  }
  if (loadProblem) {
    return <Problem who={`r/${subreddit}`} />
  }
  if (over18) {
    return <Over18 subreddit={subreddit} />
  }
  if (!items.length) {
    return <NothingOnRecord subreddit={subreddit} type={type} state={state} />
  }
  const { shownItems } = listing
  const pages = getPages(state)
  const hasPages = Boolean(pages.back || pages.next)
  const chosenYear = getChosenYear(state.after, state.before)
  return (
    <>
      <HistoryHeadline subreddit={subreddit} type={type} newest={newest} />
      <Tools type={type} state={state}>
        {items.length > 2 && (
          <button
            type="button"
            className="menu-button"
            aria-expanded={showsGraph}
            onClick={() => setShowsGraph(!showsGraph)}
          >
            <Icon name="graph" className="sign" />
            <span className="words">Karma graph</span>
          </button>
        )}
      </Tools>
      {showsGraph && shownItems.length > 0 && (
        <KarmaGraph
          items={items}
          shownItems={shownItems}
          isPosts={type === 'posts'}
          newest={newest}
        />
      )}
      <SavedFiltersLine />
      {String(keywords ?? '').trim() && shownItems.length > 0 && (
        <div className="note-line">
          <Icon name="search" small />
          <span>
            {shownItems.length} of the {items.length} on this page{' '}
            {shownItems.length === 1 ? 'has' : 'have'} "{keywords}" in{' '}
            {shownItems.length === 1 ? 'it' : 'them'}.
          </span>
        </div>
      )}
      {shownItems.map(item => (
        <HistoryCard
          key={item.name}
          item={item}
          isPost={type === 'posts'}
          newest={newest}
        />
      ))}
      {!shownItems.length && <NoWordsMatch type={type} />}
      {!pages.next && (
        <p className="end-line">
          That is all this site has on record
          {chosenYear > 0 && ` from ${chosenYear}`}.
        </p>
      )}
      {hasPages && (
        <Pages {...pages}>
          <SizeMenu n={Number(state.n)} />
        </Pages>
      )}
    </>
  )
}

export default withFetch(History)
