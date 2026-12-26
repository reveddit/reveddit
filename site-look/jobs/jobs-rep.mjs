// the small repairs that belong to the shared part
export default [
  { name: 'rep-max0', path: '/y/sample_reader/?removal_status=all&score_max=0', settle: 900, shot: false, act: async p => ({ url: p.url(), chips: await p.locator('.chips, .chip, .on-filters').allInnerTexts(), points: (await p.locator('.item, .post, .comment').allInnerTexts()).map(t => (t.match(/(-?[\d,]+) points?/) || [])[0]).slice(0, 12) }) },
  { name: 'rep-help-link', path: '/y/sample_reader/', settle: 900, shot: false, act: async p => {
    await p.locator('button.label').first().click(); await p.waitForTimeout(300)
    const before = p.url(), a = p.locator('[role=dialog] a').first(), href = await a.getAttribute('href').catch(() => null)
    if (!href) return { none: await p.locator('[role=dialog]').innerText() }
    await a.click(); await p.waitForTimeout(900); return { before, href, after: p.url(), dialog: await p.locator('[role=dialog]').count(), title: await p.title() } } },
]
