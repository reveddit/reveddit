import React from 'react'
import { CopyButton } from 'components/ui/Links'
import { StoreLinks, browserStore } from 'components/ui/Extensions'

// Browsers don't let a page open these, so it is there to copy
const EXTENSIONS_PAGE = {
  c: 'chrome://extensions',
  e: 'edge://extensions',
  f: 'about:addons',
}[browserStore || 'c']

export const TurnOnHelp = () => (
  <>
    <ol className="steps">
      <li>
        Open a new tab and go to <code>{EXTENSIONS_PAGE}</code>{' '}
        <CopyButton text={EXTENSIONS_PAGE} said="Copied">
          Copy
        </CopyButton>
      </li>
      <li>Find Reveddit Real-Time and switch it on.</li>
      <li>Come back here and reload the page.</li>
    </ol>
    <p>
      <button
        type="button"
        className="btn main"
        onClick={() => window.location.reload()}
      >
        Reload this page
      </button>
    </p>
    <p className="aside">
      Not in the list? Add it again: <StoreLinks joiner="or" />.
    </p>
  </>
)

export default TurnOnHelp
