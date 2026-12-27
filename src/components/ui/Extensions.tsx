import React, { useEffect } from 'react'
import Bowser from 'bowser'
import { ext_urls } from 'utils'
import { NewWindowLink, LinkWithCloseModal } from 'components/ui/Links'

const chromelike = ['chrome', 'chromium', 'opera', 'edge', 'vivaldi']
const chromelike_fullnames = {}
chromelike.forEach(name => {
  chromelike_fullnames[Bowser.BROWSER_MAP[name]] = true
})

const bp = Bowser.getParser(window.navigator.userAgent)
const browserName = bp.getBrowserName()

const isChrome = !!chromelike_fullnames[browserName]
const isFirefox = !!(Bowser.BROWSER_MAP['firefox'] == browserName)
const isEdge = Bowser.BROWSER_MAP['edge'] == browserName

// Which ext_urls store key fits this browser: 'c' (Chrome Web Store, also
// Opera/Vivaldi/Brave), 'f' (Firefox add-ons), 'e' (Edge add-ons), or null.
export const browserStore: 'c' | 'f' | 'e' | null = isEdge
  ? 'e'
  : isChrome
    ? 'c'
    : isFirefox
      ? 'f'
      : null

// phones and tablets cannot install the desktop extension
export const isMobileDevice = ['mobile', 'tablet'].includes(
  bp.getPlatformType()
)

export const iOS_shortcut_link = (
  <a href="https://www.icloud.com/shortcuts/d18cb266c9b6494faf8aef38ab60c607">
    iOS shortcut
  </a>
)

// Where this browser gets an add-on. Edge has a store of its own, and gets from
// Chrome's what isn't in it.
export const getStoreAddress = (extensionID): string | undefined => {
  const addresses = ext_urls[extensionID]
  return addresses?.[browserStore] || (isEdge ? addresses?.c : undefined)
}

export const ExtensionLink = ({ extensionID = 'rt' }) => {
  const address = getStoreAddress(extensionID)
  const { n: name } = ext_urls[extensionID]
  return address ? (
    <NewWindowLink href={address}>{name}</NewWindowLink>
  ) : (
    <LinkWithCloseModal to="/add-ons/">{name}</LinkWithCloseModal>
  )
}

export const STORE_NAMES = { c: 'Chrome', f: 'Firefox', e: 'Edge' }
const STORES = Object.keys(STORE_NAMES)

// "Chrome, Firefox and Edge", each leading to its store
export const StoreLinks = ({
  extensionID = 'rt',
  stores = STORES,
  joiner = 'and',
}) => (
  <>
    {stores.map((store, i) => (
      <React.Fragment key={store}>
        {i === 0 ? '' : i === stores.length - 1 ? ` ${joiner} ` : ', '}
        <NewWindowLink href={ext_urls[extensionID][store]}>
          {STORE_NAMES[store]}
        </NewWindowLink>
      </React.Fragment>
    ))}
  </>
)

// Whether this is a browser the extension can be added to right here
export const canInstallHere = Boolean(browserStore) && !isMobileDevice

export const InstallButton = ({ className = '', after = '' }) => (
  <a
    className={`btn main ${className}`}
    href={ext_urls.rt[browserStore]}
    target="_blank"
    rel="noopener"
  >
    Add to {STORE_NAMES[browserStore]}
    {after}
  </a>
)

// The button for this browser, and the other stores beside it
export const InstallLinks = () => {
  if (!canInstallHere) {
    return (
      <span>
        {isMobileDevice ? 'Install it on your computer: ' : 'It runs in '}
        <StoreLinks joiner={isMobileDevice ? 'or' : 'and'} />
      </span>
    )
  }
  return (
    <>
      <InstallButton className="large" after=", it's free" />
      <span>
        Also for{' '}
        <StoreLinks stores={STORES.filter(store => store !== browserStore)} />
      </span>
    </>
  )
}

export const ExtensionRedirect = ({ extCode = 'rt' }) => {
  useEffect(() => {
    window.location.replace(getStoreAddress(extCode) || '/add-ons/')
  }, [])
  return null
}
