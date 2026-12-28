import React, { act } from 'react'
import { parseHTML } from 'linkedom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The hook in a page: what it asks the extension about, and what it says is held

const asked = vi.hoisted(() => [] as string[][])
vi.mock('react-router-dom', () => ({ useLocation: () => ({}) }))
vi.mock('api/reddit/bridge', () => ({
  askExtension: async (_version, { ids }) => {
    asked.push(ids)
    return { ok: true, ids, titleOnly: ['t3_title'] }
  },
}))

beforeEach(() => {
  const { window, document } = parseHTML('<body><div id="page"></div></body>')
  vi.stubGlobal('document', document)
  vi.stubGlobal('window', window)
  vi.stubGlobal('location', { pathname: '/v/test/comments/abc123/a_thread/' })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('what the extension holds of what a page shows', () => {
  it('is asked for what was removed, and never for what is up', async () => {
    const { createRoot } = await import('react-dom/client')
    const { useHeldCopy } = await import('./localCopies')
    const Shown = ({ id, removed }) =>
      `${id} ${useHeldCopy(id, removed) || 'nothing'}, `
    const page = document.getElementById('page')
    const root = createRoot(page)
    const show = async (...items) => {
      const shown = items.map(([id, removed]) =>
        React.createElement(Shown, { key: id, id, removed })
      )
      await act(async () => root.render(shown))
      // the ask, and its answer
      await act(() => new Promise(resolve => setTimeout(resolve, 20)))
      return page.textContent
    }
    expect(
      await show(['t1_up', false], ['t1_a', true], ['t3_title', true])
    ).toBe('t1_up nothing, t1_a words, t3_title title, ')
    expect(asked).toEqual([['t1_a'], ['t3_title']])
    // one found removed later is asked about then, and one put back shows none
    expect(
      await show(['t1_up', true], ['t1_a', false], ['t3_title', true])
    ).toBe('t1_up words, t1_a nothing, t3_title title, ')
    expect(asked).toEqual([['t1_a'], ['t3_title'], ['t1_up']])
    await act(async () => root.unmount())
  })
})
