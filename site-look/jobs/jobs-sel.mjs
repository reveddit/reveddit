export default [{ name: 'sel-L', path: '/y/sample_reader/', act: async p => { await p.getByRole('button', { name: 'More' }).first().click(); await p.waitForTimeout(300) } }]
