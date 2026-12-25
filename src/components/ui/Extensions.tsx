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

export const is_iOS =
  [
    'iPad Simulator',
    'iPhone Simulator',
    'iPod Simulator',
    'iPad',
    'iPhone',
    'iPod',
  ].includes(navigator.platform) ||
  (navigator.userAgent.includes('Mac') && 'ontouchend' in document)

export const iOS_shortcut_link = (
  <a href="https://www.icloud.com/shortcuts/d18cb266c9b6494faf8aef38ab60c607">
    iOS shortcut
  </a>
)

export const ExtensionLink = ({ extensionID = 'rt' }) => {
  const extensionMeta = ext_urls[extensionID]
  if (isChrome) {
    return (
      <NewWindowLink href={extensionMeta.c}>{extensionMeta.n}</NewWindowLink>
    )
  } else if (isFirefox) {
    return (
      <NewWindowLink href={extensionMeta.f}>{extensionMeta.n}</NewWindowLink>
    )
  }
  return (
    <LinkWithCloseModal to="/add-ons/">{extensionMeta.n}</LinkWithCloseModal>
  )
}

const STORE_NAMES = { c: 'Chrome', f: 'Firefox', e: 'Edge' }
const STORES = Object.keys(STORE_NAMES)

// "Chrome, Firefox and Edge", each leading to its store
export const StoreLinks = ({ stores = STORES, joiner = 'and' }) => (
  <>
    {stores.map((store, i) => (
      <React.Fragment key={store}>
        {i === 0 ? '' : i === stores.length - 1 ? ` ${joiner} ` : ', '}
        <NewWindowLink href={ext_urls.rt[store]}>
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

const getExtensionURL = (extCode = 'rt') => {
  if (extCode in ext_urls) {
    if (isChrome) {
      return ext_urls[extCode].c
    } else if (isFirefox) {
      return ext_urls[extCode].f
    }
  }
  return '/add-ons/'
}

export const ExtensionRedirect = ({ extCode = 'rt' }) => {
  useEffect(() => {
    window.location.replace(getExtensionURL(extCode))
  }, [])
  return null
}
