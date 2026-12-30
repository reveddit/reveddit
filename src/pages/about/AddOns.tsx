import React from 'react'
import {
  browserStore,
  getStoreAddress,
  InstallLinks,
  iOS_shortcut_link,
  isMobileDevice,
  STORE_NAMES,
  StoreLinks,
} from 'components/ui/Extensions'
import { CopyButton, NewWindowLink } from 'components/ui/Links'
import { AppIcon } from 'components/ui/Logo'
import { WhyButton } from 'components/WhyExtension'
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

// This browser's button, and the other stores beside it
const Stores = ({ id }) => {
  const address = isMobileDevice ? undefined : getStoreAddress(id)
  const others = Object.keys(STORE_NAMES).filter(
    store => ext_urls[id][store] && ext_urls[id][store] !== address
  )
  return (
    <>
      {address && (
        <NewWindowLink className="btn" href={address}>
          Add to {STORE_NAMES[browserStore]}
        </NewWindowLink>
      )}
      {others.length > 0 && (
        <p className="aside">
          {isMobileDevice ? 'For computers: ' : address ? 'Also for ' : 'For '}
          <StoreLinks extensionID={id} stores={others} />
        </p>
      )}
    </>
  )
}

const Site = ({ name }) => (
  <NewWindowLink className="btn" href={`https://${name}`}>
    {name}
  </NewWindowLink>
)

const AddOn = ({ icon, name, site = '', get, children }) => (
  <section className="card add-on">
    <img src={`/images/add-ons/${icon}`} alt="" width="48" height="48" />
    <div className="about">
      <h3>{name}</h3>
      {site && <p className="aside">For {site}</p>}
      <p>{children}</p>
    </div>
    <div className="get">{get}</div>
  </section>
)

// Worded as the extension's own
export const Notification = () => (
  <div
    className="notification"
    role="img"
    aria-label="A notification: Your comment in r/BackyardGrowers was removed."
  >
    <AppIcon size={42} />
    <div>
      <b>reveddit real-time</b>
      Your comment in r/BackyardGrowers was removed.
    </div>
  </div>
)

const AddOns = () => (
  <Article title="Add-ons">
    <p className="intro">Free browser extensions from the makers of Reveddit</p>
    <section className="card add-on first">
      <span aria-hidden="true">
        <AppIcon size={56} />
      </span>
      <h2>{ext_urls.rt.n}</h2>
      <div className="about">
        <p>
          Know when your Reddit comments are removed. It can also save what you
          read, so you still see other people's after they're removed.
        </p>
        <Notification />
        <div className="state-row">
          <InstallLinks />
          <WhyButton />
        </div>
        <p>
          <CopyButton path="/add-ons/direct/">Copy a link to share</CopyButton>{' '}
          <span className="aside">
            It opens the right store in any browser.
          </span>
        </p>
      </div>
    </section>

    <h2>More for Reddit</h2>
    <AddOn
      icon="linker.svg"
      name={ext_urls.linker.n}
      get={<Stores id="linker" />}
    >
      One click switches between a page on Reddit and the same page on Reveddit.
    </AddOn>
    <AddOn icon="rager.svg" name={ext_urls.rager.n} get={<Stores id="rager" />}>
      Shows how old each account is and how much karma it has, right next to its
      name.
    </AddOn>

    <h2>For other sites</h2>
    <AddOn
      icon="twisitter.svg"
      name="Twisitter"
      site="X"
      get={<Site name="twisitter.com" />}
    >
      Tells you when your replies look normal to you but are hidden from
      everyone else.
    </AddOn>
    <AddOn
      icon="ghostedwatch.svg"
      name="GhostedWatch"
      site="patriots.win, scored.co and other .win sites"
      get={<Site name="ghostedwatch.com" />}
    >
      Tells you when your posts and comments are removed.
    </AddOn>

    <h2>Without an extension</h2>
    <ul>
      <li>
        <b>iPhone and iPad:</b> this {iOS_shortcut_link} opens a Reddit link on
        Reveddit.
      </li>
      <li>
        <b>Any browser:</b> drag {bookmarklet} to your bookmarks bar. On a
        Reddit page, it takes you to the same page on Reveddit.
      </li>
    </ul>
  </Article>
)

export default AddOns
