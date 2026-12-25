import React, { useState } from 'react'
import {
  useGlobalStore,
  adjust_qparams_for_selection,
  create_qparams,
  getPageType,
  localSort_types,
} from 'state'
import { getCustomClientID, truthyOrUndefined } from 'utils'
import { usePageType } from 'contexts/page'
import { TAG_META, QUARANTINE } from 'data_processing/filters'
import { Listing, getPlainWords, isNumberKnown } from 'data_processing/listing'
import {
  ALL_ACTIONS_META,
  ANTI_EVIL_REMOVED,
  AUTOMOD_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
  COLLAPSED,
  LOCKED,
  MISSING_IN_THREAD,
  MOD_OR_AUTOMOD_REMOVED,
  ORPHANED,
  REMOVED_BY_SOMEONE,
  STILL_UP,
  UNKNOWN_REMOVED,
  USER_REMOVED,
} from 'components/common/RemovedBy'
import { openPage } from 'hooks/useBackToClose'
import { clearPaginationParams } from 'components/Pagination'
import { HelpButton } from 'components/ui/Modals'
import { NewWindowLink } from 'components/ui/Links'
import { Icon, IconName } from 'components/ui/Icon'
import { Knob, Option, Switch } from 'components/ui/Option'
import { NumberField, TextField } from './fields'

// What each filter is called, what is chosen in it, and its choices. The
// laptop's row of menus and the phone's sheet are drawn from the same list.

type OptionType = 'pick' | 'radio'

export interface FilterGroup {
  key: string
  icon: IconName
  title: string
  // what is chosen in it, in a few words
  value: string
  // on its button in the laptop's row, where that says something else
  buttonText?: string
  isSet: boolean
  // under "More" in the laptop's row
  inMore?: boolean
  content: (type: OptionType, close: () => void) => React.ReactNode
}

export interface Category {
  category?: string
  category_title?: string
  category_unique_field?: string
}

interface GroupsProps extends Category {
  subreddit: string
  listing: Listing
}

// ---- sort ----

const REDDIT_SORTS = {
  user: ['new', 'top', 'hot', 'controversial'],
}

const REDDIT_SORT_TEXT = {
  new: 'New',
  top: 'Top',
  hot: 'Hot',
  controversial: 'Controversial',
}

const FROM_TEXT = {
  hour: 'Past hour',
  day: 'Past 24 hours',
  week: 'Past week',
  month: 'Past month',
  year: 'Past year',
  all: 'All time',
}

const SORTS_WITH_FROM = ['top', 'controversial']

// Reddit is asked again, so the page starts over
const loadWith = (page_type, choices: Record<string, any>) => {
  const queryParams = create_qparams()
  clearPaginationParams(queryParams)
  for (const [name, value] of Object.entries(choices)) {
    adjust_qparams_for_selection(page_type, queryParams, name, value)
  }
  openPage(window.location.pathname + queryParams.toString())
}

const useRedditSort = (page_type): FilterGroup => {
  const { sort, t } = useGlobalStore().state
  const hasFrom = page_type === 'user' && SORTS_WITH_FROM.includes(sort)
  const sortText = REDDIT_SORT_TEXT[sort] || REDDIT_SORT_TEXT.new
  const value =
    hasFrom && FROM_TEXT[t]
      ? `${sortText}, ${FROM_TEXT[t].toLowerCase()}`
      : sortText
  const choose = (sort, close) => {
    close()
    loadWith(page_type, {
      sort,
      ...(!SORTS_WITH_FROM.includes(sort) && { t: 'all' }),
    })
  }
  return {
    key: 'sort',
    icon: 'sort',
    title: 'Sort by',
    value,
    isSet: sort !== REDDIT_SORTS[page_type][0],
    content: (type, close) => (
      <>
        {REDDIT_SORTS[page_type].map(name => (
          <Option
            key={name}
            type={type}
            checked={name === sort}
            onClick={() => choose(name, close)}
          >
            {REDDIT_SORT_TEXT[name]}
          </Option>
        ))}
        {hasFrom && (
          <>
            <div className="rule" />
            {Object.keys(FROM_TEXT).map(name => (
              <Option
                key={name}
                type={type}
                checked={name === t}
                onClick={() => {
                  close()
                  loadWith(page_type, { t: name })
                }}
              >
                {FROM_TEXT[name]}
              </Option>
            ))}
          </>
        )}
      </>
    ),
  }
}

const LOCAL_SORT_TEXT = {
  date: 'New',
  score: 'Top',
  num_comments: 'Most comments',
  controversiality: 'Lowest score',
  controversiality1: 'Lowest score',
  controversiality2: 'Controversial',
  comment_length: 'Longest',
  date_observed: 'Last found missing',
  num_crossposts: 'Most crossposts',
  num_replies: 'Most replies',
  subreddit_subscribers: 'Largest subreddit',
  account_age: 'Newest account',
  account_combined_karma: 'Most account karma',
}

const POST_SORTS = [
  'date',
  'score',
  'num_comments',
  'controversiality',
  'num_crossposts',
  'account_age',
  'account_combined_karma',
]

const COMMENT_SORTS = [
  'date',
  'score',
  'num_comments',
  'controversiality2',
  'controversiality1',
  'comment_length',
  'account_age',
  'account_combined_karma',
]

const LOCAL_SORTS = {
  thread: ['score', 'date', ...COMMENT_SORTS.slice(2)],
  subreddit_comments: COMMENT_SORTS,
  subreddit_posts: POST_SORTS,
  duplicate_posts: [...POST_SORTS, 'subreddit_subscribers'],
  domain_posts: [...POST_SORTS, 'subreddit_subscribers'],
  info: [...POST_SORTS, 'subreddit_subscribers'],
  search: [...POST_SORTS, 'num_replies', 'subreddit_subscribers'],
  missing_comments: [
    'date',
    'date_observed',
    'score',
    'num_comments',
    'controversiality',
    'comment_length',
    'subreddit_subscribers',
  ],
}

// What there is to sort by where a list is made of the moderators' log alone.
// Under any other choice it stays in order of time.
const LOG_SORTS = ['date', 'comment_length']

const useLocalSort = (page_type, isFromLog: boolean): FilterGroup => {
  const { state, selection_update } = useGlobalStore()
  const { localSortReverse } = state
  const isListed = name => !isFromLog || LOG_SORTS.includes(name)
  const localSort = isListed(state.localSort)
    ? state.localSort
    : localSort_types.date
  const sorts = (LOCAL_SORTS[page_type] || POST_SORTS).filter(isListed)
  const text = LOCAL_SORT_TEXT[localSort] || LOCAL_SORT_TEXT.date
  // an address can name one that the list leaves out
  const listed = sorts.some(name => localSort_types[name] === localSort)
    ? sorts
    : [localSort, ...sorts]
  return {
    key: 'sort',
    icon: 'sort',
    title: 'Sort by',
    value: localSortReverse ? `${text}, reversed` : text,
    isSet: localSort !== getDefaultSort(page_type) || localSortReverse,
    content: (type, close) => (
      <>
        {listed.map(name => (
          <Option
            key={name}
            type={type}
            checked={localSort === localSort_types[name]}
            onClick={() => {
              close()
              selection_update('localSort', localSort_types[name], page_type)
            }}
          >
            {LOCAL_SORT_TEXT[name]}
          </Option>
        ))}
        <div className="rule" />
        <Switch
          checked={Boolean(localSortReverse)}
          onChange={checked =>
            selection_update('localSortReverse', checked, page_type)
          }
        >
          <Knob />
          The other way round
        </Switch>
      </>
    ),
  }
}

const getDefaultSort = page_type =>
  page_type === 'thread'
    ? localSort_types.score
    : page_type === 'duplicate_posts'
      ? localSort_types.num_comments
      : localSort_types.date

// ---- kind ----

const USER_KINDS = [
  ['', 'Comments and posts'],
  ['comments', 'Comments'],
  ['submitted', 'Posts'],
  ['gilded', 'Gilded'],
]

// A list of another kind, of the same user or subreddit
const openKind = (path, queryParams = create_qparams('/')) => {
  const parts = window.location.pathname.split('/').slice(0, 3)
  openPage(
    [...parts, path].filter((part, i) => i === 0 || part).join('/') +
      '/' +
      queryParams.toString()
  )
}

// The filters go along, but not what says which part of the list to load
const openUserKind = path => {
  const queryParams = create_qparams()
  clearPaginationParams(queryParams)
  for (const name of ['all', 'limit', 'show']) {
    queryParams.delete(name)
  }
  openKind(path, queryParams)
}

const useUserKind = (): FilterGroup => {
  const current = window.location.pathname.split('/')[3] || ''
  const [, text] =
    USER_KINDS.find(([path]) => path === current) || USER_KINDS[0]
  return {
    key: 'kind',
    icon: 'kind',
    title: 'Kind',
    value: text,
    isSet: text !== USER_KINDS[0][1],
    content: (type, close) =>
      USER_KINDS.map(([path, kind]) => (
        <Option
          key={path}
          type={type}
          checked={kind === text}
          onClick={() => {
            close()
            openUserKind(path)
          }}
        >
          {kind}
        </Option>
      )),
  }
}

const useSubredditKind = (page_type, subreddit): FilterGroup => {
  const { over18 } = useGlobalStore().state
  const isAll = subreddit === 'all'
  const hasHistory = !isAll && !truthyOrUndefined(over18)
  const kinds = [
    {
      text: 'Posts',
      path: '',
      isCurrent: page_type === 'subreddit_posts',
    },
    {
      text: 'Comments',
      path: 'comments',
      isCurrent: page_type === 'subreddit_comments',
    },
    ...(hasHistory
      ? [
          {
            text: 'Most upvoted removed comments',
            path: 'history',
            isCurrent: false,
          },
          {
            text: 'Most upvoted removed posts',
            path: 'history',
            search: '?content=posts',
            isCurrent: false,
          },
        ]
      : []),
    // Reddit gives what this list needs only to those who have an API key
    ...(getCustomClientID() || page_type === 'missing_comments'
      ? [
          {
            text: 'Comments missing from their threads',
            path: 'missing-comments',
            isCurrent: page_type === 'missing_comments',
          },
        ]
      : []),
  ]
  const current = kinds.find(kind => kind.isCurrent) || kinds[0]
  return {
    key: 'kind',
    icon: 'kind',
    title: 'Kind',
    value: current.text,
    isSet: false,
    content: (type, close) =>
      kinds.map(({ text, path, isCurrent, search = '' }: any) => (
        <Option
          key={text}
          type={type}
          checked={isCurrent}
          onClick={() => {
            close()
            openKind(path, create_qparams('/' + search))
          }}
        >
          {text}
        </Option>
      )),
  }
}

// ---- subreddit, post, domain or author ----

const CATEGORY_WORDS = {
  subreddit: {
    title: 'Subreddit',
    all: 'All subreddits',
    find: 'Find a subreddit',
    icon: 'subreddit',
    prefix: 'r/',
  },
  link_title: {
    title: 'Post',
    all: 'All posts',
    find: 'Find a post',
    icon: 'kind',
    prefix: '',
  },
  domain: {
    title: 'Website',
    all: 'All websites',
    find: 'Find a website',
    icon: 'link',
    prefix: '',
  },
  author: {
    title: 'Author',
    all: 'All authors',
    find: 'Find an author',
    icon: 'person',
    prefix: '',
  },
} as const

const CategoryOptions = ({ category, unique_field, listing, type, close }) => {
  const { state, categoryFilter_update } = useGlobalStore()
  const page_type = usePageType()
  const [search, setSearch] = useState('')
  const { all, find, prefix } = CATEGORY_WORDS[category]
  const chosen = String(state['categoryFilter_' + category] || 'all')
  const names: Record<string, string> = {}
  for (const item of state.items as any[]) {
    names[item[unique_field]] = item[category]
  }
  const { countsByCategory } = listing
  const values = Object.keys(names)
    // the name of someone who deleted their account isn't known
    .filter(value => names[value])
    .filter(value =>
      names[value].toLowerCase().includes(search.trim().toLowerCase())
    )
    .sort(
      (a, b) =>
        countsByCategory[b] - countsByCategory[a] ||
        names[a].toLowerCase().localeCompare(names[b].toLowerCase())
    )
  const choose = value => {
    close()
    categoryFilter_update(category, value, page_type)
  }
  const total = (Object.values(countsByCategory) as number[]).reduce(
    (sum, count) => sum + count,
    0
  )
  return (
    <>
      <label className="field">
        <Icon name="search" small />
        <input
          type="text"
          value={search}
          placeholder={find}
          aria-label={find}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={e => setSearch(e.target.value)}
        />
      </label>
      <div className="scroll">
        {!search && (
          <Option
            type={type}
            checked={chosen === 'all'}
            count={total}
            onClick={() => choose('all')}
          >
            {all}
          </Option>
        )}
        {values.map(value => (
          <Option
            key={value}
            type={type}
            checked={chosen.toLowerCase() === value.toLowerCase()}
            count={countsByCategory[value]}
            onClick={() => choose(value)}
          >
            {prefix + names[value]}
          </Option>
        ))}
        {!values.length && <p className="nothing">None of them has that.</p>}
      </div>
    </>
  )
}

const useCategory = ({
  category,
  category_unique_field,
  listing,
}): FilterGroup => {
  const { state } = useGlobalStore()
  const { title, all, icon, prefix } = CATEGORY_WORDS[category]
  const chosen = String(state['categoryFilter_' + category] || 'all')
  const isSet = chosen !== 'all'
  const item = isSet
    ? (state.items as any[]).find(
        item =>
          String(item[category_unique_field]).toLowerCase() ===
          chosen.toLowerCase()
      )
    : null
  const name = item?.[category] || chosen
  return {
    key: 'category',
    icon,
    title,
    value: isSet ? prefix + name : all,
    buttonText: isSet ? prefix + name : title,
    isSet,
    content: (type, close) => (
      <CategoryOptions
        {...{ category, listing, type, close }}
        unique_field={category_unique_field}
      />
    ),
  }
}

// ---- what happened ----

const ONLY_WITH_LOG = [
  MOD_OR_AUTOMOD_REMOVED,
  AUTOMOD_REMOVED,
  AUTOMOD_REMOVED_MOD_APPROVED,
]

const COMMENT_ACTIONS = [
  ...ONLY_WITH_LOG,
  UNKNOWN_REMOVED,
  ANTI_EVIL_REMOVED,
  LOCKED,
  COLLAPSED,
  ORPHANED,
  MISSING_IN_THREAD,
  USER_REMOVED,
  STILL_UP,
]

const isNot =
  (...left) =>
  action =>
    !left.includes(action)

const ACTIONS = {
  user: COMMENT_ACTIONS.filter(isNot(...ONLY_WITH_LOG, USER_REMOVED)),
  thread: COMMENT_ACTIONS.filter(isNot(ORPHANED)),
  subreddit_comments: COMMENT_ACTIONS.filter(isNot(MISSING_IN_THREAD)),
  missing_comments: COMMENT_ACTIONS.filter(isNot(COLLAPSED)),
  info: COMMENT_ACTIONS.filter(isNot(MISSING_IN_THREAD)),
  search: COMMENT_ACTIONS.filter(isNot(MISSING_IN_THREAD)),
}

const POST_ACTIONS = COMMENT_ACTIONS.filter(
  isNot(COLLAPSED, ORPHANED, MISSING_IN_THREAD)
)

const HideInstead = ({ name }) => {
  const { state, selection_update } = useGlobalStore()
  const page_type = usePageType()
  return (
    <Switch
      checked={Boolean(state[name])}
      onChange={checked => selection_update(name, checked, page_type)}
    >
      <Knob />
      Hide these instead
    </Switch>
  )
}

const useHappened = (page_type, listing): FilterGroup => {
  const { state, removedByFilter_update } = useGlobalStore()
  const { removedByFilter, exclude_action } = state
  // which of the filter's own names an option stands for
  const getNames = action =>
    page_type === 'user' && action === UNKNOWN_REMOVED
      ? REMOVED_BY_SOMEONE
      : [action]
  const isChosen = action =>
    getNames(action).some(name => name in removedByFilter)
  const actions = (ACTIONS[page_type] || POST_ACTIONS)
    .map(action => ({
      action,
      checked: isChosen(action),
      count: listing.countAction(action),
    }))
    .filter(
      ({ action, checked, count }) =>
        checked || count || !ONLY_WITH_LOG.includes(action)
    )
  const chosen = actions.filter(({ checked }) => checked)
  const text =
    chosen.length === 1
      ? ALL_ACTIONS_META[chosen[0].action].filter_text
      : `${chosen.length} reasons`
  const value = exclude_action ? `Not: ${text}` : text
  return {
    key: 'happened',
    icon: 'happened',
    title: 'What happened',
    value: chosen.length ? value : 'Anything',
    buttonText: chosen.length ? value : 'What happened',
    isSet: chosen.length > 0,
    content: () => (
      <>
        {actions.map(({ action, checked, count }) => (
          <Option
            key={action}
            type="check"
            checked={checked}
            count={count}
            onClick={() =>
              removedByFilter_update(
                {
                  checked: !checked,
                  value: checked ? getNames(action).join() : action,
                },
                page_type
              )
            }
          >
            {ALL_ACTIONS_META[action].filter_text}
          </Option>
        ))}
        <div className="rule" />
        <HideInstead name="exclude_action" />
        <p className="about">
          <HelpButton hash="action_help">What do these mean?</HelpButton>
        </p>
      </>
    ),
  }
}

// ---- under "More" ----

const useTags = (page_type): FilterGroup => {
  const { state, tagsFilter_update } = useGlobalStore()
  const { tagsFilter, exclude_tag } = state
  const tags = Object.keys(TAG_META).filter(
    tag => page_type !== 'thread' || tag !== QUARANTINE
  )
  const chosen = tags.filter(tag => tag in tagsFilter)
  const text =
    chosen.length === 1 ? TAG_META[chosen[0]].text : `${chosen.length} on`
  return {
    key: 'tags',
    icon: 'person',
    title: 'Author and tags',
    value: chosen.length ? (exclude_tag ? `Not: ${text}` : text) : 'Any',
    isSet: chosen.length > 0,
    inMore: true,
    content: () => (
      <>
        {tags.map(tag => (
          <Option
            key={tag}
            type="check"
            checked={tag in tagsFilter}
            onClick={() =>
              tagsFilter_update(
                { checked: !(tag in tagsFilter), value: tag },
                page_type
              )
            }
          >
            {TAG_META[tag].text}
          </Option>
        ))}
        <HideInstead name="exclude_tag" />
      </>
    ),
  }
}

const NUMBERS = {
  score: 'Points',
  num_comments: 'Comments on the post',
  link_score: 'Points of the post',
  age: 'Age, in minutes',
  link_age: 'Age of the post, in minutes',
  comment_length: 'Length, in characters',
  num_subscribers: 'Subreddit size',
  account_age: 'Account age, in days',
  account_combined_karma: 'Account karma',
}

const without = (...left) =>
  Object.keys(NUMBERS).filter(name => !left.includes(name))

const NUMBERS_OF_PAGE = {
  user: without('account_age', 'account_combined_karma'),
  thread: without('num_comments', 'link_score', 'link_age', 'num_subscribers'),
  subreddit_posts: without(
    'link_score',
    'link_age',
    'comment_length',
    'num_subscribers'
  ),
  subreddit_comments: without('num_subscribers'),
}

const AtLeastAtMost = ({ name, title, isNew }) => (
  <>
    <p className="group-title">{title}</p>
    <div className="pair">
      <NumberField
        name={name + '_min'}
        label={title}
        hint="At least"
        autoFocus={isNew}
      />
      <NumberField name={name + '_max'} label={title} hint="At most" />
    </div>
  </>
)

const isSetNumber = (state, name) =>
  ['_min', '_max'].some(end => (state[name + end] ?? '') !== '')

const NumberFields = ({ page_type }) => {
  const { state } = useGlobalStore()
  const [added, setAdded] = useState([] as string[])
  const names = NUMBERS_OF_PAGE[page_type] || Object.keys(NUMBERS)
  const shown = Object.keys(NUMBERS).filter(
    name => name === 'score' || added.includes(name) || isSetNumber(state, name)
  )
  const others = names.filter(
    name => !shown.includes(name) && isNumberKnown(state, name)
  )
  return (
    <>
      {shown.map(name => (
        <AtLeastAtMost
          key={name}
          name={name}
          title={NUMBERS[name]}
          isNew={added.includes(name)}
        />
      ))}
      {others.length > 0 && (
        <>
          <p className="group-title">Another number</p>
          <label className="field">
            <select
              value=""
              aria-label="Another number"
              onChange={e => setAdded([...added, e.target.value])}
            >
              <option value="">Choose one</option>
              {others.map(name => (
                <option key={name} value={name}>
                  {NUMBERS[name]}
                </option>
              ))}
            </select>
            <Icon name="down" small />
          </label>
        </>
      )}
    </>
  )
}

const useNumbers = (page_type): FilterGroup => {
  const { state } = useGlobalStore()
  const set = Object.keys(NUMBERS).filter(name => isSetNumber(state, name))
  const [name] = set
  const min = state[name + '_min'] ?? ''
  const max = state[name + '_max'] ?? ''
  const ends = [
    min !== '' && `at least ${min}`,
    max !== '' && `at most ${max}`,
  ].filter(Boolean)
  return {
    key: 'numbers',
    icon: 'vote',
    title: 'Points and numbers',
    value: !set.length
      ? 'Any'
      : set.length === 1
        ? `${NUMBERS[name].split(',')[0]} ${ends.join(', ')}`
        : `${set.length} on`,
    isSet: set.length > 0,
    inMore: true,
    content: () => <NumberFields page_type={page_type} />,
  }
}

export const HOW_WORDS_WORK = (
  <>
    <p>
      Without quotes, an item has to have all the words you type, in any order.
      Capital letters make no difference.
    </p>
    <ul>
      <li>
        <code>fox trot -delta</code> finds what has "fox" and "trot" in it, but
        not "delta".
      </li>
      <li>
        <code>"find this phrase"</code> finds those words in that order.
      </li>
      <li>
        <code>"this|that"</code> finds either one. For those who know regular
        expressions: quotes take any.
      </li>
      <li>
        <code>"."</code> finds anything, such as any flair at all, and{' '}
        <code>-"."</code> finds what has none.
      </li>
    </ul>
    <p>
      <NewWindowLink reddit="/jh52dn">More about this</NewWindowLink>
    </p>
  </>
)

const useFlairAndLink = (page_type): FilterGroup => {
  const { state } = useGlobalStore()
  const hasPosts = page_type !== 'thread'
  const fields = [
    hasPosts && ['post_flair', 'Post flair'],
    ['user_flair', 'User flair'],
    hasPosts && ['filter_url', 'Part of the address'],
  ].filter(Boolean) as [string, string][]
  const set = fields.filter(([name]) => state[name])
  return {
    key: 'flair',
    icon: 'label',
    title: hasPosts ? 'Flair and link' : 'Flair',
    value: !set.length
      ? 'Any'
      : set.length === 1
        ? getPlainWords(String(state[set[0][0]]))
        : `${set.length} on`,
    isSet: set.length > 0,
    inMore: true,
    content: () => (
      <>
        <p className="group-title">Flair</p>
        <div className="pair">
          {fields
            .filter(([name]) => name !== 'filter_url')
            .map(([name, label]) => (
              <TextField
                key={name}
                name={name}
                label={label}
                show={getPlainWords}
              />
            ))}
        </div>
        {hasPosts && (
          <>
            <p className="group-title">Link</p>
            <TextField name="filter_url" label="Part of the address" />
          </>
        )}
        <p className="about">
          <HelpButton title="Finding words" content={HOW_WORDS_WORK}>
            How words are found
          </HelpButton>
        </p>
      </>
    ),
  }
}

// Threads only: replies under what they reply to, and how deep that goes
const useReplies = (): FilterGroup => {
  const { state, selection_update } = useGlobalStore()
  const { showContext, limitCommentDepth } = state
  return {
    key: 'replies',
    icon: 'happened',
    title: 'Replies',
    value: showContext ? 'Under their parent' : 'One list',
    isSet: !showContext,
    inMore: true,
    content: () => (
      <>
        <Switch
          checked={Boolean(showContext)}
          onChange={checked =>
            selection_update('showContext', checked, 'thread')
          }
        >
          <Knob />
          Show replies under their parent
        </Switch>
        <Switch
          checked={Boolean(limitCommentDepth)}
          onChange={checked =>
            selection_update('limitCommentDepth', checked, 'thread')
          }
        >
          <Knob />
          Fold long chains of replies
        </Switch>
      </>
    ),
  }
}

const REDDIT_SORT_PAGES = Object.keys(REDDIT_SORTS)

const SUBREDDIT_PAGES = [
  'subreddit_posts',
  'subreddit_comments',
  'missing_comments',
]

// Without an API key, a subreddit's list has only what the moderators' log says.
// That is known before it loads, so the filters don't change once it has.
const useIsFromLog = page_type => {
  const { items } = useGlobalStore().state
  return items.length
    ? items.some(({ only_in_log }) => only_in_log)
    : ['subreddit_posts', 'subreddit_comments'].includes(page_type) &&
        !getCustomClientID()
}

// Every hook runs on every page, and each page takes the ones it has a use for
export const useFilterGroups = ({
  subreddit,
  listing,
  category = 'subreddit',
  category_unique_field = 'subreddit',
}: GroupsProps): FilterGroup[] => {
  const page_type = getPageType(usePageType())
  const isUserPage = page_type === 'user'
  const isThread = page_type === 'thread'
  const redditSort = useRedditSort(
    REDDIT_SORT_PAGES.includes(page_type) ? page_type : 'user'
  )
  const isFromLog = useIsFromLog(page_type)
  const localSort = useLocalSort(page_type, isFromLog)
  const userKind = useUserKind()
  const subredditKind = useSubredditKind(page_type, subreddit)
  const categoryGroup = useCategory({
    category,
    category_unique_field,
    listing,
  })
  const categories = Object.keys(listing.countsByCategory)
  const isCategoryKnown = categories.length
    ? categories.some(name => name !== 'undefined')
    : !(isFromLog && page_type === 'subreddit_posts')
  const happened = useHappened(page_type, listing)
  const tags = useTags(page_type)
  const numbers = useNumbers(page_type)
  const flairAndLink = useFlairAndLink(page_type)
  const replies = useReplies()
  return [
    REDDIT_SORT_PAGES.includes(page_type) ? redditSort : localSort,
    isUserPage && userKind,
    SUBREDDIT_PAGES.includes(page_type) && subredditKind,
    isCategoryKnown && categoryGroup,
    happened,
    // the log has no points, numbers or flair to go by
    ...[tags, numbers, flairAndLink].filter(({ isSet }) => !isFromLog || isSet),
    isThread && replies,
  ].filter(Boolean) as FilterGroup[]
}
