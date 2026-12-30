import { parseHTML } from 'linkedom'
import { describe, expect, it, vi } from 'vitest'
import { cleanText, findHits, readPassage } from './find'

const PASSAGES = [
  'What is a shadowban? A shadowban hides all of a user’s content.',
  'Can I be notified? Yes, Reveddit Real-Time notifies you of removals.',
  'Why was it removed? Mods removed it. Ask the mods.',
]

// The words found, passage by passage
const find = (text: string, passages = PASSAGES) =>
  findHits(text, passages).map((hits, i) =>
    hits.map(({ start, end }) => passages[i].slice(start, end))
  )

describe('findHits', () => {
  it('finds every place, in capitals or not', () => {
    expect(find('Shadow')).toEqual([['shadow', 'shadow'], [], []])
    expect(find('MODS')).toEqual([[], [], ['Mods', 'mods']])
  })

  it('finds the text as a whole before it looks for its words', () => {
    expect(find('mods removed')).toEqual([[], [], ['Mods removed']])
    expect(find('removed mods')).toEqual([
      [],
      [],
      ['removed', 'Mods', 'removed', 'mods'],
    ])
  })

  it('only counts what has all of the words', () => {
    expect(find('content mods')).toEqual([[], [], []])
    expect(find('hides content')).toEqual([['hides', 'content'], [], []])
  })

  it('leaves short words out of a question', () => {
    expect(find('why is it removed?')).toEqual([
      [],
      [],
      ['Why', 'removed', 'removed'],
    ])
  })

  it('takes a space for a hyphen, and a straight quote for a curly one', () => {
    expect(find('real time')).toEqual([[], ['Real-Time'], []])
    expect(find("user's  content")).toEqual([['user’s content'], [], []])
    expect(find('"a"', ['say “a”'])).toEqual([['“a”']])
  })

  it('finds signs that mean something in a pattern', () => {
    expect(find('[removed]', ['shows [removed] (or not)'])).toEqual([
      ['[removed]'],
    ])
    expect(find('(or', ['shows [removed] (or not)'])).toEqual([['(or']])
    expect(find('c++ \\d', ['c++ \\d'])).toEqual([['c++ \\d']])
  })

  it('finds nothing with one letter, a space or a hyphen', () => {
    for (const text of ['', ' ', 'a', ' a ', '-', '- -', '--']) {
      expect(cleanText(text)).toBe('')
      expect(find(text)).toEqual([[], [], []])
    }
  })

  it('finds nothing that ends one block and begins the next', () => {
    expect(find('one two', ['one\0two'])).toEqual([['one', 'two']])
    expect(find('ne tw', ['one\0two'])).toEqual([['ne', 'tw']])
  })
})

describe('readPassage', () => {
  it('leaves out the words of a drawing', () => {
    const { document } = parseHTML(
      '<summary><h3>Why?</h3></summary><div class="words">' +
        '<p>To see removals.</p><div role="img"><p>Made up</p></div></div>'
    )
    vi.stubGlobal('document', document)
    vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 })
    const { text } = readPassage(document.querySelectorAll('summary, .words'))
    vi.unstubAllGlobals()
    expect(text).toBe('\0Why?\0To see removals.')
  })
})
