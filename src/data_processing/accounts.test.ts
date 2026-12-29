import { describe, expect, it, vi } from 'vitest'
import { takeAccountFromPage } from './accounts'

vi.mock('api/reddit', () => ({}))

describe('the account of a user page', () => {
  const take = async (user_about: Record<string, any>) => {
    const items = [{ author: 'ann', author_fullname: 't2_ann' }]
    let state: Record<string, any> = {
      ...{ items, authors: {}, author_fullnames: {} },
      user_about: { name: 'ann', created_utc: 1, ...user_about },
    }
    await takeAccountFromPage({
      getState: () => state,
      setState: async more => (state = { ...state, ...more }),
    })
    return state.authors.ann
  }

  it('has the karma Reddit gives', async () => {
    expect(await take({ link_karma: 2, comment_karma: 3 })).toMatchObject({
      ...{ link_karma: 2, comment_karma: 3, combined_karma: 5 },
    })
  })

  it('has no karma where Reddit’s answer has none', async () => {
    const { link_karma, comment_karma } = await take({})
    expect([link_karma, comment_karma]).toEqual([undefined, undefined])
  })
})
