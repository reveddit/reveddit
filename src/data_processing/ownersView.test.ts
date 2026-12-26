import { describe, expect, it } from 'vitest'
import { showOwnersView } from './ownersView'

// The extension's fields (real-time-extension src/src/bridge.ts, addOwnView)
describe('what only its owner sees of an item', () => {
  const shown = (item: Record<string, any>): Record<string, any> => {
    showOwnersView(item)
    return item
  }

  it('is the words of what was removed, where [removed] stood', () => {
    expect(
      shown({ body: '[removed]', removed: true, reveddit_own_body: 'mine' })
    ).toMatchObject({ body: 'mine', removed: true })
    expect(
      shown({ selftext: '[removed]', reveddit_own_selftext: 'my post' })
    ).toMatchObject({ selftext: 'my post' })
  })

  it('is that others see a comment collapsed', () => {
    expect(
      shown({ body: 'up', collapsed: false, reveddit_collapsed: true })
    ).toMatchObject({ body: 'up', collapsed: true })
  })

  it('changes nothing without those fields', () => {
    const item = { body: '[removed]', selftext: '', collapsed: false }
    expect(shown({ ...item })).toEqual(item)
  })
})
