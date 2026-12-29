import React, { useContext, useEffect, useState } from 'react'
import { getCustomClientID } from 'utils'
import { LoadProblem, useGlobalStore } from 'state'
import ModalContext from 'contexts/modal'
import { usePageType } from 'contexts/page'
import {
  BRIDGE_UNSUPPORTED_CONTEXT,
  getKeyTrouble,
  getTechnicalDetails,
  getTransportStatus,
} from 'api/reddit/status'
import { NO_BOT_CHECK, isOwnServerError } from 'api/common'
import { extensionSupportsBridge } from 'api/reddit/bridge'
import {
  getShownExtensionStatus,
  useExtensionStatus,
} from 'api/reddit/extensionStatus'
import { Example } from 'components/Example'
import { Headline } from 'components/Headline'
import { Loading } from 'components/LoadState'
import { TurnOnHelp } from 'components/TurnOnHelp'
import { WhyText, WHY_TITLE } from 'components/WhyExtension'
import { Icon } from 'components/ui/Icon'
import { CopyButton, NewWindowLink } from 'components/ui/Links'
import {
  InstallLinks,
  StoreLinks,
  browserStore,
  isMobileDevice,
} from 'components/ui/Extensions'

const reload = () => window.location.reload()

const Fold = ({ title, children }) => (
  <details>
    <summary>
      {title}
      <Icon name="down" small />
    </summary>
    <div className="inside">{children}</div>
  </details>
)

const TechnicalDetails = ({ isFold = false }) => {
  const { loadProblem } = useGlobalStore().state
  const words = getTechnicalDetails({
    hasApiKey: Boolean(getCustomClientID()),
    message: loadProblem?.message,
    outcome: loadProblem?.outcome,
  })
  return isFold ? (
    <Fold title="Technical details">{words}</Fold>
  ) : (
    <details className="technical">
      <summary>
        Technical details
        <Icon name="down" small />
      </summary>
      <p>{words}</p>
    </details>
  )
}

export const SettingsButton = () => {
  const { openModal } = useContext(ModalContext)
  return (
    <button
      type="button"
      className="link-button"
      onClick={() => openModal({ hash: 'settings' })}
    >
      settings
    </button>
  )
}

const KeyNote = () =>
  getKeyTrouble() === 'refused' && (
    <p className="aside">
      Your Reddit API key didn't work either. You can check it in{' '}
      <SettingsButton />.
    </p>
  )

// ---- the extension runs, or a key is set, and still nothing came ----

interface Trouble {
  title: string
  words: React.ReactNode
}

const NO_ANSWER: Trouble = {
  title: "Reddit didn't answer",
  words:
    "The extension is running, so the problem is most likely on Reddit's side. It often works again a minute later.",
}

const NO_ANSWER_TO_KEY: Trouble = {
  title: "Reddit didn't answer",
  words:
    "The problem is most likely on Reddit's side or in your connection, not in your API key. It often works again a minute later.",
}

const KEY_REFUSED: Trouble = {
  title: "Reddit didn't take your API key",
  words: (
    <>
      You can check it in <SettingsButton />.
    </>
  ),
}

const TURNED_OFF: Trouble = {
  title: 'Reveddit Real-Time is turned off',
  words:
    "This page loads through it. Turn it on in your browser's extensions page, then try again.",
}

const NOT_THERE: Trouble = {
  title: 'Reddit refused this website',
  words: (
    <>
      The free extension, <a href="/add-ons/">Reveddit Real-Time</a>, still gets
      an answer.
    </>
  ),
}

// when the page asked, and it runs by now
const RUNS_AGAIN: Trouble = {
  title: "The extension wasn't running",
  words: 'It is now, so try again.',
}

// Reddit's own answer, which the extension passes on
const REFUSED: Trouble = {
  title: 'Reddit refused this request',
  words:
    "The extension asked for this page, and Reddit refused. It may work again in a few minutes. If you see this on every page, Reddit is refusing this site's requests.",
}

const TROUBLES: Record<string, Trouble> = {
  'refused (403)': REFUSED,
  'refused (404)': REFUSED,
  // Reddit's web pages, once it refuses its data (0.0.6.10)
  'refused (no_pages)': REFUSED,
  'not running': RUNS_AGAIN,
  'not detected': RUNS_AGAIN,
  'no response': {
    title: "The extension didn't answer",
    words:
      "This page got no answer from Reveddit Real-Time. If it was just updated or turned off, reload the page. If that doesn't help, restart your browser.",
  },
  'refused (not_logged_in)': {
    title: "This window isn't signed in to Reddit",
    words: (
      <>
        The extension reads Reddit through your own login. Sign in at{' '}
        <NewWindowLink reddit="/">www.reddit.com</NewWindowLink> or{' '}
        <NewWindowLink reddit="/" old>
          old.reddit.com
        </NewWindowLink>{' '}
        in this window, then try again. In Firefox, a private window has a login
        of its own.
      </>
    ),
  },
  [BRIDGE_UNSUPPORTED_CONTEXT]: {
    title: "The extension can't work in this window",
    words:
      "Open this page in a regular window, outside any container. From a Firefox private window or container tab, its requests would carry your regular window's Reddit login instead of this tab's. If Firefox is set to never remember history, every window counts as private.",
  },
  'refused (rate_limited)': {
    title: 'Reddit asked this browser to slow down',
    words: 'Wait a few minutes, then try again.',
  },
  'refused (budget_exhausted)': {
    title: 'This site has used its share of requests for now',
    words:
      'The rest are for the extension, so that it can keep checking your own account. Wait a few minutes, then try again.',
  },
  'refused (busy)': {
    title: 'The extension is checking your own posts and comments right now',
    words: 'Try again in a few seconds.',
  },
  'refused (login_unconfirmed)': {
    title: "Reddit didn't say which account this window is signed in to",
    words: 'Try again in a minute.',
  },
}

const TOO_MANY: Trouble = {
  title: 'Reddit says there were too many requests',
  words: 'Try again in 5 minutes.',
}

const OWN_SERVER: Trouble = {
  title: "This site's own server didn't answer",
  words: 'This page comes from there. It often works again a minute later.',
}

const BOT_CHECK: Trouble = {
  title: "The check for bots didn't load",
  words:
    'Before it answers, this site checks that you are not a bot. That runs through challenges.cloudflare.com, which a content blocker can stop. Allow it for this site, then try again.',
}

const NEEDS_UPDATE: Trouble = {
  title: 'Your Reveddit Real-Time is out of date',
  words: (
    <>
      It still tells you about removals, but this site can only connect through
      version 0.0.5.21 or newer, and yours hasn't updated.{' '}
      <a href="/update-help/">How to update it</a>
    </>
  ),
}

export const getTrouble = (problem?: LoadProblem | null): Trouble => {
  const { message = '', outcome = getTransportStatus('bridge') } = problem || {}
  if (isOwnServerError(message)) {
    return message === NO_BOT_CHECK ? BOT_CHECK : OWN_SERVER
  }
  const key = getKeyTrouble()
  if (key === 'too_many' || /too many requests/i.test(message)) {
    return TOO_MANY
  }
  const extension = getShownExtensionStatus()
  if (extension !== 'running') {
    if (key === 'no_answer' || getTransportStatus('apikey') === 'ok') {
      return NO_ANSWER_TO_KEY
    }
    if (extension === 'not-running') {
      return TURNED_OFF
    }
    return key === 'refused' ? KEY_REFUSED : NOT_THERE
  }
  if (!extensionSupportsBridge()) {
    return NEEDS_UPDATE
  }
  return TROUBLES[outcome] || NO_ANSWER
}

const NoAnswer = ({ who }) => {
  const { loadProblem } = useGlobalStore().state
  const { title, words } = getTrouble(loadProblem)
  return (
    <>
      <Headline who={who}>{title}</Headline>
      <div className="plain-message" role="alert">
        <p>{words}</p>
        <KeyNote />
        <div className="actions">
          <button type="button" className="btn main" onClick={reload}>
            <Icon name="retry" small />
            Try again
          </button>
        </div>
        <TechnicalDetails />
      </div>
    </>
  )
}

// ---- without the extension ----

// A private window starts without the extension's last sighting
// (extensionStatus.ts), so one where the browser doesn't run the extension
// looks the same as a browser that never had it
const PRIVATE_WINDOWS = {
  f: 'In a private window, Firefox runs it only if you allow that: open about:addons, choose Reveddit Real-Time, set Run in Private Windows to Allow, and reload this page.',
  e: "In an InPrivate window, Edge runs it only if you allow that: open Reveddit Real-Time's Details on edge://extensions, tick Allow in InPrivate, and reload this page.",
  c: "In an incognito or private window, your browser runs it only if you allow that: open Reveddit Real-Time's Details on your browser's extensions page, allow it in incognito, and reload this page.",
}

const TurnedOff = () => {
  const { openModal } = useContext(ModalContext)
  return (
    <>
      <h1>Reveddit Real-Time is turned off</h1>
      <p className="lead">
        It can't tell you about removals while it is off, and this page loads
        through it. Turn it on in your browser's extensions page, then reload.
      </p>
      <KeyNote />
      <div className="actions">
        <button type="button" className="btn main large" onClick={reload}>
          Reload this page
        </button>
        <button
          type="button"
          className="btn large"
          onClick={() =>
            openModal({ title: 'How to turn it on', content: <TurnOnHelp /> })
          }
        >
          How to turn it on
        </button>
        <span>
          Removed it? Add it again: <StoreLinks joiner="or" />
        </span>
      </div>
    </>
  )
}

const NeverHadIt = () => (
  <>
    <h1>This page needs the free extension</h1>
    <p className="lead">
      Reddit shows you your own removed comments as if nothing happened, and a
      website can't tell. Reveddit Real-Time can. It tells you when it happens,
      and it makes this page load.
    </p>
    <KeyNote />
    <div className="actions">
      {isMobileDevice ? (
        <>
          <CopyButton
            text={window.location.href}
            className="btn main large"
            said="Address copied"
          >
            <Icon name="link" />
            Copy this page's address
          </CopyButton>
          <span>
            Open it on a computer with <StoreLinks joiner="or" /> to install.
          </span>
        </>
      ) : (
        <InstallLinks />
      )}
    </div>
  </>
)

const NeedsExtension = ({ who, isOff }) => {
  const isThread = usePageType() === 'thread'
  return (
    <div className="needs-extension">
      {isOff ? <TurnedOff /> : <NeverHadIt />}
      <div className="folds">
        <Fold title={WHY_TITLE}>
          <div className="why-text">
            <WhyText />
          </div>
        </Fold>
        {!isOff && PRIVATE_WINDOWS[browserStore] && !isMobileDevice && (
          <Fold title="Already have it?">{PRIVATE_WINDOWS[browserStore]}</Fold>
        )}
        {!getCustomClientID() && (
          <Fold title="Have a Reddit API key?">
            Adding it in <SettingsButton /> also reconnects this site. Reddit no
            longer issues new keys.
          </Fold>
        )}
        <TechnicalDetails isFold />
      </div>
      <Example
        isThread={isThread}
        not={isThread ? 'this thread' : who || 'this page'}
      />
    </div>
  )
}

const RELOADED_AT = 'reloadedForExtensionAt'
const RELOAD_AGAIN_AFTER_MS = 60 * 1000

// Once a minute at most, for an extension that comes and goes
const reloadForExtension = () => {
  try {
    const { sessionStorage } = window
    const last = Number(sessionStorage.getItem(RELOADED_AT))
    if (Date.now() - last < RELOAD_AGAIN_AFTER_MS) {
      return false
    }
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch {
    return false
  }
  reload()
  return true
}

// A page that couldn't load says why where its headline goes
export const Problem = ({ who = '' }) => {
  const extension = useExtensionStatus()
  const { loadProblem } = useGlobalStore().state
  const [isReloading, setIsReloading] = useState(false)
  const isRunning = extension === 'running'
  // Reddit took the key, or nothing says that it didn't
  const keyWorks =
    getTransportStatus('apikey') === 'ok' ||
    ['too_many', 'no_answer'].includes(getKeyTrouble())
  const wantsExtension =
    !keyWorks &&
    loadProblem?.isConnection &&
    !isOwnServerError(loadProblem.message)
  // It wasn't there when this page asked for something, and now it runs
  const isBack =
    wantsExtension &&
    isRunning &&
    ['not running', 'not detected'].includes(getTransportStatus('bridge'))

  useEffect(() => {
    if (isBack) {
      setIsReloading(reloadForExtension())
    }
  }, [isBack])

  if (isReloading) {
    return <Loading who={who} />
  }
  return isRunning || !wantsExtension ? (
    <NoAnswer who={who} />
  ) : (
    <NeedsExtension who={who} isOff={extension === 'not-running'} />
  )
}

export default Problem
