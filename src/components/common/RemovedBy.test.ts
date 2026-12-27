import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import RemovedBy from 'components/common/RemovedBy'

// the labels pull in the site's components; these cut that short
vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))
vi.mock('components/modals/ActionHelp', () => ({ ActionHelp: () => null }))
vi.mock('data_processing/comments', () => ({
  modlogSaysBotRemoved: () => false,
}))

const DAY = 86400
const now = Math.floor(Date.now() / 1000)

const comment = (extra: Record<string, any> = {}) => ({
  name: 't1_a',
  body: 'words',
  score: 4,
  created_utc: now - 5 * DAY,
  collapsed: true,
  ...extra,
})
const html = (element: React.ReactNode) =>
  renderToStaticMarkup(element as React.ReactElement)
const shown = item => html(React.createElement(RemovedBy, item))
const text = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, "'")
    .trim()
// What a click on its label says
const help = item => {
  const [label]: any[] = React.Children.toArray(RemovedBy(item).props.children)
  return text(label.props.details.map(html).join(' '))
}

describe('a comment that others see collapsed', () => {
  const FOUND = {
    reveddit_collapsed: true,
    reveddit_collapsed_utc: now - 5 * DAY + 60,
  }

  it('has a clock with when the extension checked it, once that is a while ago', () => {
    const markup = shown(comment(FOUND))
    expect(text(markup)).toMatch(
      /^Collapsed for others\s+\?\s+checked 5 days ago$/
    )
    expect(markup).toContain('its thread showed it collapsed')
    expect(help(comment(FOUND))).toBe(
      "Checked 5 days ago, 1 minute after you posted it. Once the extension finds a comment collapsed, it doesn't check it again, so this may have changed."
    )
  })

  it('has no clock before that, and says when at a click', () => {
    const fresh = comment({
      created_utc: now - 3600,
      reveddit_collapsed: true,
      reveddit_collapsed_utc: now - 3540,
    })
    expect(shown(fresh)).not.toContain('checked')
    expect(help(fresh)).toMatch(/^Checked 59 minutes ago, 1 minute after/)
  })

  it('has neither where its thread says so right now', () => {
    expect(text(shown(comment()))).toMatch(/^Collapsed for others\s+\?$/)
    expect(shown(comment())).toContain('its thread shows it collapsed')
    expect(help(comment())).toBe('')
  })

  it('has no clock beside the label of a removal', () => {
    const removed = { ...FOUND, removed: true, removedby: 'unknown' }
    expect(shown(comment(removed))).not.toContain('checked')
    expect(shown(comment(removed))).toContain('Removed by')
  })
})
