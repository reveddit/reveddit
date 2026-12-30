// Finds words in the answers and marks them, as the browser's own search would.
// That one can't look into a closed answer in every browser.

export interface Hit {
  start: number
  end: number
}

const SHORTEST_TEXT = 2
// A shorter word says little: "is it true" looks for "true"
const SHORTEST_WORD = 3

// Straight quotes also find curly ones, and "real time" finds "real-time"
const toPattern = (text: string) =>
  text
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['‘’]/g, "['‘’]")
    .replace(/["“”]/g, '["“”]')
    .replace(/[\s-]+/g, '[\\s-]+')

const findAll = (passage: string, texts: string[]): Hit[] =>
  [...passage.matchAll(new RegExp(texts.map(toPattern).join('|'), 'gi'))].map(
    ({ index, 0: found }) => ({ start: index, end: index + found.length })
  )

const getWords = (text: string) => {
  const words = [...new Set(text.toLowerCase().split(/\s+/))]
    .map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean)
    // the longest first, or "remove" would take the place of "removed"
    .sort((a, b) => b.length - a.length)
  const long = words.filter(word => word.length >= SHORTEST_WORD)
  return long.length ? long : words
}

// What is looked for, or '' as long as there isn't enough of it
export const cleanText = (text: string) => {
  const clean = text.replace(/^[\s-]+|[\s-]+$/g, '')
  return clean.length < SHORTEST_TEXT ? '' : clean
}

// The hits in each passage. If the text as a whole isn't in any of them, those
// count that have all of its words.
export const findHits = (text: string, passages: string[]): Hit[][] => {
  const clean = cleanText(text)
  if (!clean) {
    return passages.map(() => [])
  }
  const hits = passages.map(passage => findAll(passage, [clean]))
  const words = getWords(clean)
  if (!words.length || hits.some(({ length }) => length)) {
    return hits
  }
  return passages.map(passage =>
    words.every(word => findAll(passage, [word]).length)
      ? findAll(passage, words)
      : []
  )
}

// ---- on the page ----

export interface Passage {
  text: string
  // each piece of text on the page, and where it begins in the passage
  pieces: { node: Text; start: number }[]
}

const BLOCKS = 'p, li, h3, h4, blockquote'
// The words in a drawing are part of the picture
const DRAWING = '[role="img"]'
// Between two blocks, so that nothing is found across them
const BLOCK_END = '\0'

export const readPassage = (elements: Iterable<Element>): Passage => {
  const passage: Passage = { text: '', pieces: [] }
  let block: Element | null = null
  for (const element of elements) {
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const node = texts.currentNode as Text
      if (node.parentElement.closest(DRAWING)) {
        continue
      }
      const itsBlock = node.parentElement.closest(BLOCKS)
      if (itsBlock !== block) {
        passage.text += BLOCK_END
        block = itsBlock
      }
      passage.pieces.push({ node, start: passage.text.length })
      passage.text += node.data
    }
  }
  return passage
}

// Puts the hits into <mark>. One that goes over a link has several of them.
// React drew the page and still owns its pieces of text, so undo brings them
// back.
export const markHits = (
  { pieces }: Passage,
  hits: Hit[]
): { marks: HTMLElement[][]; undo: () => void } => {
  const marks: HTMLElement[][] = hits.map(() => [])
  const undos: (() => void)[] = []
  for (const { node, start } of pieces) {
    const { data } = node
    const parts: ChildNode[] = []
    let done = 0
    hits.forEach((hit, i) => {
      const from = Math.max(hit.start - start, 0)
      const to = Math.min(hit.end - start, data.length)
      if (from >= to) {
        return
      }
      const mark = document.createElement('mark')
      mark.textContent = data.slice(from, to)
      marks[i].push(mark)
      parts.push(new Text(data.slice(done, from)), mark)
      done = to
    })
    if (parts.length) {
      parts.push(new Text(data.slice(done)))
      node.replaceWith(...parts)
      undos.push(() => {
        parts[0].replaceWith(node)
        parts.forEach(part => part.remove())
      })
    }
  }
  return { marks, undo: () => undos.forEach(undo => undo()) }
}
