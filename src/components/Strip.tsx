import React, { useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { get, getCustomClientID, put } from 'utils'
import { useGlobalStore } from 'state'
import ModalContext from 'contexts/modal'
import { useIsMobile } from 'hooks/mobile'
import { useExtensionVersion, isStuckVersion } from 'hooks/useExtensionVersion'
import { useExtensionUpdate } from 'hooks/useExtensionUpdate'
import {
  ShownExtensionStatus,
  useExtensionStatus,
} from 'api/reddit/extensionStatus'
import {
  BRIDGE_UNSUPPORTED_CONTEXT,
  getKeyTrouble,
  useTransportStatus,
} from 'api/reddit/status'
import { Icon, IconName } from 'components/ui/Icon'
import { Menu } from 'components/ui/Menu'
import {
  InstallButton,
  StoreLinks,
  canInstallHere,
  isMobileDevice,
} from 'components/ui/Extensions'
import { WhyExtension, WHY_TITLE } from 'components/WhyExtension'
import { TurnOnHelp } from 'components/TurnOnHelp'

// Once hidden, news stays hidden. A problem to fix is only hidden for the
// session: it is still a problem tomorrow.
const readHidden = (key: string, forSession: boolean): boolean => {
  if (!forSession) {
    return get(key, false)
  }
  try {
    return window.sessionStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

const writeHidden = (key: string, forSession: boolean) => {
  try {
    if (forSession) {
      window.sessionStorage.setItem(key, 'true')
    } else {
      put(key, true)
    }
  } catch {
    // storage blocked: hidden on this page only
  }
}

const Line = ({
  look,
  icon,
  hideKey,
  forSession = true,
  saysWhy = false,
  action = null,
  children,
}: {
  look: 'info' | 'warn'
  icon: IconName
  hideKey: string
  forSession?: boolean
  saysWhy?: boolean
  action?: React.ReactNode
  children: React.ReactNode
}) => {
  const [isHidden, setIsHidden] = useState(() =>
    readHidden(hideKey, forSession)
  )
  const [isWhyOpen, setIsWhyOpen] = useState(false)
  const isMobile = useIsMobile()
  const { pathname } = useLocation()
  useEffect(() => setIsWhyOpen(false), [pathname])
  if (isHidden) {
    return null
  }
  const hide = () => {
    writeHidden(hideKey, forSession)
    setIsHidden(true)
  }
  // a phone has no room for a box beside the words, so it opens below them
  const why = isMobile ? (
    <button
      type="button"
      className="why-button"
      aria-expanded={isWhyOpen}
      onClick={() => setIsWhyOpen(!isWhyOpen)}
    >
      {WHY_TITLE}
    </button>
  ) : (
    <Menu buttonClass="why-button" boxClass="why-box" label={WHY_TITLE}>
      <div className="why-text">
        <WhyExtension />
      </div>
    </Menu>
  )
  return (
    <aside className={`strip ${look}`} aria-label="About the extension">
      <div className="in">
        <Icon name={icon} small />
        <div>
          {children}
          {saysWhy && <> {why}</>}
          {isMobile && action && <div>{action}</div>}
        </div>
        {!isMobile && action}
        <button
          type="button"
          className="icon-button"
          aria-label="Hide this"
          title="Hide this"
          onClick={hide}
        >
          <Icon name="close" small />
        </button>
      </div>
      {isMobile && isWhyOpen && (
        <div className="why-text">
          <WhyExtension />
        </div>
      )}
    </aside>
  )
}

const StuckLine = ({ version }) => (
  <Line look="warn" icon="warn" hideKey="stuckExtensionBannerDismissed">
    <b>Reveddit Real-Time is stuck on version {version}</b> and no longer
    updates. To fix it, open chrome://extensions, turn on Developer mode (top
    right) and press Update.{' '}
    <Link to="/update-help/">Still stuck? Tell us which browser you use</Link>
  </Line>
)

// Chrome's and Edge's versions after 0.0.5.24 ask the browser to update as soon
// as they read the same feed, and older ones update within the browser's usual
// few hours. Firefox checks once a day, and an extension has no way to ask.
const UpdateLine = ({ store, installed, available }) => (
  <Line
    look="info"
    icon="update"
    hideKey={`extensionUpdateBannerDismissed_${available}`}
  >
    <b>Version {available} is out.</b> You have {installed}.{' '}
    {store === 'firefox' ? (
      <>
        Firefox can take a day to install it on its own.{' '}
        <Link to="/update-help/">How to update now</Link>
      </>
    ) : (
      <>
        Your browser should install it within a few hours.{' '}
        <Link to="/update-help/">Not updating?</Link>
      </>
    )}
  </Line>
)

// It runs, but refuses this window. Known once a page's read is refused.
const WindowLine = () => (
  <Line look="warn" icon="warn" hideKey="dismissedExtensionWindowBanner">
    <b>Reveddit Real-Time can't connect this site to Reddit</b> from a Firefox
    private window or container tab. Open this page in a regular window, outside
    any container.
  </Line>
)

const OffLine = () => {
  const modal = useContext(ModalContext)
  const apiKey = useTransportStatus('apikey')
  const hasKey =
    Boolean(getCustomClientID()) && getKeyTrouble(apiKey) !== 'refused'
  return (
    <Line
      look="warn"
      icon="warn"
      hideKey="dismissedExtensionOffBanner"
      saysWhy
      action={
        <button
          type="button"
          className="btn small"
          onClick={() =>
            modal.openModal({
              title: 'How to turn it on',
              content: <TurnOnHelp />,
            })
          }
        >
          How to turn it on
        </button>
      }
    >
      <b>Reveddit Real-Time is turned off.</b> It can't tell you about removals
      {!hasKey && ", and this site can't reach Reddit"}.
    </Line>
  )
}

const NewsLine = () => (
  <Line
    look="info"
    icon="info"
    hideKey="hasSeenRedditBreakingChangeBanner_2024"
    forSession={false}
    saysWhy
    action={canInstallHere && <InstallButton className="small" />}
  >
    <b>A website can't see what was removed from your account.</b>{' '}
    {isMobileDevice ? (
      'A free extension for computers can.'
    ) : canInstallHere ? (
      'The free extension can.'
    ) : (
      <>
        The free extension for <StoreLinks /> can.
      </>
    )}
  </Line>
)

// The line above the header. Nothing while all is well: the header says that
// the extension runs. Nothing either in a state the page itself speaks of, or
// the same button would be there twice.
export const Strip = ({
  ownStates = [],
}: {
  ownStates?: ShownExtensionStatus[]
}) => {
  const extension = useExtensionStatus()
  const bridge = useTransportStatus('bridge')
  const version = useExtensionVersion()
  const update = useExtensionUpdate()
  const { loadProblem } = useGlobalStore().state

  if (version && isStuckVersion(version)) {
    return <StuckLine version={version} />
  }
  if (update) {
    return <UpdateLine key={update.available} {...update} />
  }
  if (extension === 'running') {
    return bridge === BRIDGE_UNSUPPORTED_CONTEXT ? <WindowLine /> : null
  }
  // The page itself says so then
  if (loadProblem?.isConnection || ownStates.includes(extension)) {
    return null
  }
  return extension === 'not-running' ? <OffLine /> : <NewsLine />
}

export default Strip
