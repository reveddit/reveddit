const copy = async p => { await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); await p.getByRole('button', { name: 'Copy link' }).first().click(); await p.waitForTimeout(250); return { toast: await p.locator('.toast').allInnerTexts(), clip: await p.evaluate(() => navigator.clipboard.readText()).catch(e => String(e)) } }
export default [
  { name: 'g-copy-own', path: '/y/sample_reader/', settle: 900, act: copy, shot: false },
  { name: 'g-copy-all', path: '/y/sample_reader/?removal_status=all', settle: 900, act: copy, shot: false },
  { name: 'g-copy-other', path: '/y/potting_shed_test/', settle: 900, act: copy, shot: false },
  { name: 'g-copy-one', path: '/y/sample_reader/', settle: 900, shot: false, act: async p => { await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); await p.getByRole('button', { name: 'Copy direct link' }).first().click(); await p.waitForTimeout(250); return { toast: await p.locator('.toast').allInnerTexts(), clip: await p.evaluate(() => navigator.clipboard.readText()).catch(e => String(e)) } } },
  { name: 'g-title', path: '/y/sample_reader/', settle: 900, shot: false, act: p => p.title() },
  { name: 'g-title-faq', path: '/about/faq/', settle: 900, shot: false, act: p => p.title() },
  { name: 'g-title-404', path: '/nowhere/at/all', settle: 1200, shot: false, act: p => p.title() },
]
