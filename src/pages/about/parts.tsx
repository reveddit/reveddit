import React, { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { extensionSupportsBridge } from 'api/reddit/bridge'
import {
  useExtensionStatus,
  useRunningExtensionVersion,
} from 'api/reddit/extensionStatus'
import { TurnOnHelp } from 'components/TurnOnHelp'
import { InstallLinks } from 'components/ui/Extensions'
import { Icon } from 'components/ui/Icon'
import { HelpButton } from 'components/ui/Modals'

// The page is drawn after the browser looked for the # in its address, so it
// has to go there itself
export const useGoToHash = () => {
  const { hash, key } = useLocation()
  useEffect(() => {
    document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash, key])
}

// A page to read from top to bottom
export const Article = ({
  title,
  date = null,
  children,
}: {
  title: string
  date?: React.ReactNode
  children: React.ReactNode
}) => {
  useGoToHash()
  return (
    <article className="article">
      <h1>{title}</h1>
      {date && <p className="date">{date}</p>}
      {children}
    </article>
  )
}

const TURN_ON = 'How to turn it on'

// Whether the extension runs here, and if not, what to do about it
export const ExtensionState = ({
  whenRunning = null,
}: {
  whenRunning?: React.ReactNode
}) => {
  const extension = useExtensionStatus()
  // known a little later than that it runs
  useRunningExtensionVersion()
  if (extension === 'running' && extensionSupportsBridge()) {
    return whenRunning
  }
  if (extension === 'absent') {
    return <InstallLinks />
  }
  return (
    <>
      <span className="state warn">
        <Icon name="warn" />
        {extension === 'running'
          ? 'Your Reveddit Real-Time is out of date'
          : 'Reveddit Real-Time is turned off'}
      </span>
      {extension === 'running' ? (
        <Link className="btn" to="/update-help/">
          How to update it
        </Link>
      ) : (
        <HelpButton className="btn" title={TURN_ON} content={<TurnOnHelp />}>
          {TURN_ON}
        </HelpButton>
      )}
    </>
  )
}
