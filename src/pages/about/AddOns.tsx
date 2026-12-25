import React from 'react'
import {
  browserStore,
  InstallLinks,
  iOS_shortcut_link,
  isMobileDevice,
} from 'components/ui/Extensions'
import { CopyButton, NewWindowLink } from 'components/ui/Links'
import { Article } from 'pages/about/parts'
import { ext_urls } from 'utils'

// React takes javascript: out of an address, so it is set by hand
export const bookmarklet = (
  <a
    className="bookmarklet"
    ref={node =>
      node &&
      node.setAttribute(
        'href',
        'javascript: if (location.hostname.match(/reddit\\.com$/)) {location.host = "reveddit.com";}'
      )
    }
  >
    reveddit
  </a>
)

const STORE_NAMES = { c: 'Chrome', e: 'Edge', f: 'Firefox' }
// This browser's own first
const STORES = Object.keys(STORE_NAMES).sort(
  (a, b) => Number(b === browserStore) - Number(a === browserStore)
)

const Stores = ({ id }) => {
  const stores = STORES.filter(store => ext_urls[id][store])
  if (isMobileDevice) {
    return (
      <span className="aside">
        Install it on your computer:{' '}
        {stores.map((store, i) => (
          <React.Fragment key={store}>
            {i > 0 && ' or '}
            <NewWindowLink href={ext_urls[id][store]}>
              {STORE_NAMES[store]}
            </NewWindowLink>
          </React.Fragment>
        ))}
      </span>
    )
  }
  return (
    <>
      {stores.map(store => (
        <NewWindowLink key={store} className="btn" href={ext_urls[id][store]}>
          Add to {STORE_NAMES[store]}
        </NewWindowLink>
      ))}
    </>
  )
}

const AddOn = ({ id, children }) => (
  <section className="card">
    <h2>{ext_urls[id].n}</h2>
    {children}
    <p className="row">
      <Stores id={id} />
    </p>
  </section>
)

const AddOns = () => (
  <Article title="Add-ons">
    <section className="card">
      <h2>{ext_urls.rt.n}</h2>
      <p>Notifies you when any of your content on reddit has been removed.</p>
      <img
        src="/images/screenshot-notification-smaller.png"
        alt="A notification for redditor_3975: 4 new [mod removed] actions, click to view"
        width="321"
        height="44"
      />
      <div className="state-row">
        <InstallLinks />
      </div>
      <p>
        <CopyButton path="/add-ons/direct/">Copy a direct sharelink</CopyButton>{' '}
        <span className="aside">
          copies a link that navigates directly according to the browser.
        </span>
      </p>
    </section>
    <AddOn id="linker">
      <p>
        One click icon to jump between viewing content on reddit and reveddit.
      </p>
    </AddOn>
    <AddOn id="rager">
      <p>Shows the account age and karma for all accounts on reddit pages.</p>
    </AddOn>
    <AddOn id="q">
      <p>Allows quarantined content to be viewed on reveddit.</p>
      <p>This is not necessary if the Real-Time Extension is installed.</p>
    </AddOn>
    <section className="card">
      <h2>Miscellaneous</h2>
      <ul>
        <li>{iOS_shortcut_link}</li>
        <li>{bookmarklet} bookmarklet</li>
      </ul>
    </section>
    <section className="card">
      <h2>GhostedWatch</h2>
      <p>
        Detects silent removals on patriots.win, scored.co, and communities.win.
        The same problem reveddit solves on Reddit: your content gets removed
        and you're never told. GhostedWatch monitors your posts and notifies you
        when it happens.
      </p>
      <p>
        <NewWindowLink href="https://ghostedwatch.com">
          ghostedwatch.com
        </NewWindowLink>
      </p>
    </section>
  </Article>
)

export default AddOns
