import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DOMParser } from 'linkedom'
import { localCopyWords, SPOILER_CLASS } from './localCopyHTML'

// A local copy's words are drawn through the allowlist: what a forged copy
// could carry (script, handlers, styles, other schemes) never reaches the page.
// The elements are rendered as React draws them, then read back.

beforeAll(() => {
  vi.stubGlobal('DOMParser', DOMParser)
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const draw = (html: string): Element => {
  const markup = renderToStaticMarkup(
    createElement('div', null, localCopyWords(html))
  )
  const page = new DOMParser().parseFromString(
    `<html><body>${markup}</body></html>`,
    'text/html'
  )
  return page.body.firstElementChild as unknown as Element
}

const allAttributes = (box: Element) =>
  Array.from(box.querySelectorAll('*')).flatMap(el =>
    Array.from(el.attributes).map(({ name }) => name)
  )

describe('local copy allowlist', () => {
  it("keeps what Reddit's markdown makes", () => {
    const box = draw(
      '<div class="md"><p>Some <strong>bold</strong>, <em>slanted</em> and <code>code</code> words.</p>' +
        '<blockquote><p>quoted</p></blockquote><ol start="3"><li>three</li></ol>' +
        '<table><thead><tr><th align="left">a</th></tr></thead><tbody><tr><td colspan="2">b</td></tr></tbody></table></div>'
    )
    expect(box.querySelector('p strong')?.textContent).toBe('bold')
    expect(box.querySelector('blockquote p')?.textContent).toBe('quoted')
    expect(box.querySelector('ol')?.getAttribute('start')).toBe('3')
    expect(box.querySelector('th')?.getAttribute('align')).toBe('left')
    // linkedom keeps the name as React writes it; a browser lowercases it
    expect(box.querySelector('td')?.getAttribute('colSpan')).toBe('2')
    expect(box.querySelector('div')?.hasAttribute('class')).toBe(false)
  })

  it('drops scripts and other code, with what they hold', () => {
    const box = draw(
      '<p>before</p><script>alert(1)</script><style>p{color:red}</style>' +
        '<iframe src="https://example.com/">frame</iframe><object data="x">obj</object>' +
        '<embed src="x"><template><p>t</p></template><noscript>ns</noscript>' +
        '<svg><script>alert(2)</script><a href="https://example.com/">svg link</a></svg>' +
        '<math><mi>x</mi></math><textarea>typed</textarea><select><option>o</option></select>' +
        '<!-- a comment --><p>after</p>'
    )
    expect(box.textContent).toBe('beforeafter')
    expect(box.querySelectorAll('*').length).toBe(2)
  })

  it('drops event handlers, styles, ids and classes', () => {
    const box = draw(
      '<p onclick="alert(1)" style="position:fixed" id="header" class="removed notice">words</p>' +
        '<a href="https://example.com/" onmouseover="alert(2)" style="color:red" class="x">link</a>' +
        '<span onerror="x" data-x="y" title="kept">span</span>'
    )
    expect(allAttributes(box).sort()).toEqual(
      ['href', 'rel', 'target', 'title'].sort()
    )
    expect(box.querySelector('span')?.getAttribute('title')).toBe('kept')
  })

  it('keeps http and https links, opened apart with no referrer', () => {
    const box = draw(
      '<a href="https://example.com/a?b=1&amp;c=2">secure</a> <a href="http://example.com/">plain</a> <a href="/r/test/">reddit</a>'
    )
    const links = Array.from(box.querySelectorAll('a'))
    expect(links.map(a => a.getAttribute('href'))).toEqual([
      'https://example.com/a?b=1&c=2',
      'http://example.com/',
      'https://www.reddit.com/r/test/',
    ])
    for (const a of links) {
      expect(a.getAttribute('rel')).toBe('noopener noreferrer')
      expect(a.getAttribute('target')).toBe('_blank')
    }
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java&#x09;script:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'mailto:someone@example.com',
    'blob:https://www.reveddit.com/x',
  ])('drops a link to %s', href => {
    const box = draw(`<a href="${href.replace(/"/g, '&quot;')}">words</a>`)
    const a = box.querySelector('a')
    expect(box.textContent).toBe('words')
    expect(a?.hasAttribute('href')).toBe(false)
    expect(a?.hasAttribute('target')).toBe(false)
  })

  it('shows pictures and videos as labelled links, fetching nothing', () => {
    const box = draw(
      '<p><img src="https://i.example.com/a.png" onerror="alert(1)" alt="x"></p>' +
        '<p><img src="javascript:alert(1)"></p>' +
        '<p><a href="https://example.com/"><img src="https://i.example.com/b.png"></a></p>' +
        '<video src="https://v.example.com/c.mp4"></video>'
    )
    expect(box.querySelector('img')).toBe(null)
    expect(box.querySelector('video')).toBe(null)
    const links = Array.from(box.querySelectorAll('a'))
    expect(links.map(a => [a.textContent, a.getAttribute('href')])).toEqual([
      ['[image]', 'https://i.example.com/a.png'],
      ['[image]', 'https://example.com/'],
      ['[video]', 'https://v.example.com/c.mp4'],
    ])
    expect(box.textContent).toContain('[image]')
    expect(allAttributes(box)).not.toContain('onerror')
    expect(allAttributes(box)).not.toContain('src')
  })

  it('gives other tags way to their words', () => {
    const box = draw(
      '<form action="https://evil.example/"><input value="x"><button>Press</button></form><custom-thing>inside</custom-thing><base href="https://evil.example/"><meta http-equiv="refresh" content="0">'
    )
    expect(box.textContent).toBe('Pressinside')
    expect(box.querySelectorAll('*').length).toBe(0)
  })

  it("keeps a spoiler's class and no other", () => {
    const box = draw(
      `<p><span class="${SPOILER_CLASS} other">secret</span></p><shreddit-spoiler>new reddit's</shreddit-spoiler>`
    )
    const spoilers = Array.from(box.querySelectorAll('span'))
    expect(spoilers.map(s => [s.getAttribute('class'), s.textContent])).toEqual(
      [
        [SPOILER_CLASS, 'secret'],
        [SPOILER_CLASS, "new reddit's"],
      ]
    )
  })
})
