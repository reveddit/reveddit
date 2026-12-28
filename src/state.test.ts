import { beforeEach, describe, expect, it, vi } from 'vitest'

// What the filters write into the address, and what is saved of them, against
// a window of plain objects

vi.mock('snuownd', () => ({
  default: { getParser: () => ({ render: (s: string) => s }) },
}))
vi.mock('components/layout/DefaultLayout', () => ({
  pageTypes: {
    subreddit_posts: 'subreddit_posts',
    aggregations: 'aggregations',
  },
}))
vi.mock('api/reveddit', () => ({
  agg_defaults_for_page: { limit: 50, sort: 'top', type: 'comments' },
}))

const PAGE = '/y/sample_reader/'

let address: { pathname: string; search: string; hash: string; href: string }
let store: Map<string, string>

const goTo = (path: string) => {
  const { pathname, search, hash } = new URL(path, 'https://site.test')
  Object.assign(address, { pathname, search, hash, href: path })
}

beforeEach(() => {
  vi.resetModules()
  store = new Map()
  address = { pathname: PAGE, search: '', hash: '', href: PAGE }
  vi.stubGlobal('window', {
    location: Object.assign(address, { origin: 'https://site.test' }),
    history: { state: null, replaceState: (_s, _t, to: string) => goTo(to) },
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  })
})

// The page as it opens at an address, with what was saved for it
const open = async (search = '') => {
  goTo(PAGE + search)
  const { useGlobalStore, keepWrittenAddress } = await import('state')
  const { getState } = useGlobalStore
  getState().setQueryParamsFromSavedDefaults('user')
  await getState().setStateFromCurrentURL('user')
  return {
    keepWrittenAddress,
    actions: getState(),
    state: () => getState().state,
  }
}

const save = (filters: Record<string, any>) =>
  store.set('defaultFilters', JSON.stringify({ user: filters }))

describe('filters in the address', () => {
  it('names only what differs from the page as it is', async () => {
    const { actions, state } = await open()
    await actions.selection_update('score_min', '5', 'user')
    expect(address.search).toBe('?score_min=5')
    await actions.selection_update('score_min', '', 'user')
    expect(address.search).toBe('')
    expect(state().removedFilter).toBe('removed')
  })

  it.each([
    `it's`,
    '50% off',
    'a&b',
    'slugs+snails',
    'müsli',
    '"^Zone 7\\(b\\)$"',
  ])('finds %s again in an address it wrote', async words => {
    const { actions, state } = await open()
    await actions.selection_update('keywords', words, 'user')
    expect(state().keywords).toBe(words)
    const written = address.search
    // opened anew, it stays as it is, so no page goes round in circles
    await actions.setStateFromCurrentURL('user')
    expect(state().keywords).toBe(words)
    await actions.selection_update('score_min', '1', 'user')
    expect(address.search).toBe(`${written}&score_min=1`)
  })

  it('keeps the address of the filters when Back closes a box', async () => {
    const { actions, keepWrittenAddress } = await open('?keywords=basil')
    await actions.selection_update('score_min', '5', 'user')
    const written = address.search
    goTo(PAGE + '?keywords=basil')
    keepWrittenAddress()
    expect(address.search).toBe(written)
    // another page has filters of its own
    goTo('/y/potting_shed_test/')
    keepWrittenAddress()
    expect(address.search).toBe('')
  })
})

describe('reasons and "Show all"', () => {
  it('leaves "Show all" on when a reason is chosen', async () => {
    const { actions, state } = await open('?removal_status=all')
    await actions.removedByFilter_update(
      { checked: true, value: 'locked' },
      'user'
    )
    expect(state().removedFilter).toBe('all')
    expect(state().removedByFilter).toEqual({ locked: true })
  })

  it('takes the chosen reasons back to show all, but not the hidden ones', async () => {
    const chosen = await open('?removedby=locked')
    await chosen.actions.removedFilter_update('all', 'user')
    expect(address.search).toBe('?removal_status=all')
    const hidden = await open('?removedby=locked&exclude_action=true')
    await hidden.actions.removedFilter_update('all', 'user')
    expect(hidden.state().removedByFilter).toEqual({ locked: true })
  })

  it('no longer hides once no reason is left', async () => {
    const { actions } = await open('?removedby=locked&exclude_action=true')
    await actions.removedByFilter_update(
      { checked: false, value: 'locked' },
      'user'
    )
    expect(address.search).toBe('')
  })
})

describe('saved filters', () => {
  it('are on when the page opens, except where the address says otherwise', async () => {
    save({ removedFilter: 'all', score_min: 5 })
    const plain = await open()
    expect(plain.state()).toMatchObject({ removedFilter: 'all', score_min: 5 })
    const named = await open('?score_min=2')
    expect(named.state().score_min).toBe(2)
  })

  it('can be undone, and stay undone when the page opens again', async () => {
    save({ removedFilter: 'all', keywords: 'basil' })
    const { actions, state } = await open()
    await actions.removedFilter_update('removed', 'user')
    await actions.selection_update('keywords', '', 'user')
    expect(state()).toMatchObject({ removedFilter: 'removed', keywords: '' })
    const again = await open(address.search)
    expect(again.state()).toMatchObject({
      removedFilter: 'removed',
      keywords: '',
    })
  })

  it('go with "Clear all", a saved order too', async () => {
    save({ localSort: 'score', localSortReverse: true, keywords: 'basil' })
    const { actions, state } = await open()
    expect(state().localSort).toBe('score')
    actions.clearFilters('user')
    expect(state()).toMatchObject({
      localSort: 'date',
      localSortReverse: false,
      keywords: '',
      numTimesCleared: 1,
    })
  })

  it('say whether one of them is on', async () => {
    save({ keywords: 'basil', removedFilter: 'removed' })
    const { actions } = await open()
    expect(actions.savedFiltersAreOn('user')).toBe(true)
    await actions.selection_update('keywords', '', 'user')
    expect(actions.savedFiltersAreOn('user')).toBe(false)
  })

  it('can be left for good', async () => {
    save({ keywords: 'basil' })
    const { actions, state } = await open()
    actions.stopUsingSavedFilters('user')
    expect(address.search).toBe('')
    expect(state().keywords).toBe('')
    expect((await open()).state().keywords).toBe('')
  })

  it('do not turn what the address hides into what it asks for', async () => {
    save({ removedByFilter: { locked: true }, exclude_action: true })
    expect((await open()).state()).toMatchObject({
      removedByFilter: { locked: true },
      exclude_action: true,
    })
    expect((await open('?removedby=locked')).state().exclude_action).toBe(false)
  })
})

describe('a page that takes the place of another', () => {
  const change = async () => {
    const { getStoreOfPage, useGlobalStore } = await import('state')
    const { getState } = useGlobalStore
    const open = (page: string) => {
      getState().startOver()
      getState().setState({ storedPage: page })
      return getStoreOfPage(page)
    }
    return { open, stored: () => getState().state }
  }

  it('starts with nothing of the last one, also where loading wrote into it', async () => {
    const { open, stored } = await change()
    const first = open('subreddit_posts,news')
    first.getState().itemsLookup.a = { id: 'a' } as any
    await first.setSuccess({ items: [{ id: 'a' }] as any, over18: true })
    expect(stored()).toMatchObject({ loading: false, over18: true })
    open('aggregations,news')
    expect(stored()).toMatchObject({
      items: [],
      itemsLookup: {},
      over18: undefined,
    })
  })

  it("doesn't hear the last one's late answers", async () => {
    const { open, stored } = await change()
    const first = open('subreddit_posts,news')
    await first.setLoading()
    const second = open('aggregations,news')
    await second.setLoading()
    await first.setState({ over18: true })
    await first.setSuccess({ items: [{ id: 'a' }] as any })
    await first.setError({ loadProblem: { isConnection: true } })
    expect(stored()).toMatchObject({
      loading: true,
      error: false,
      loadProblem: null,
      items: [],
      over18: undefined,
    })
    // nor does the last one write into what the new one has
    first.getState().itemsLookup.a = { id: 'a' } as any
    expect(stored().itemsLookup).toEqual({})
    await second.setSuccess({ items: [{ id: 'b' }] as any })
    expect(stored().items).toEqual([{ id: 'b' }])
  })
})
