import React, { useContext, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useGlobalStore } from 'state'
import ModalContext from 'contexts/modal'
import { useIsMobile } from 'hooks/mobile'
import useTheme from 'hooks/useTheme'
import { extensionSupportsBridge } from 'api/reddit/bridge'
import {
  useExtensionStatus,
  useRunningExtensionVersion,
} from 'api/reddit/extensionStatus'
import { Icon } from 'components/ui/Icon'
import { SiteName } from 'components/ui/Logo'
import { Menu } from 'components/ui/Menu'
import { LookUp, lookUpRandomUser, useNamesWork } from 'components/LookUp'
import { RunningExtension } from 'components/WhyExtension'

const LookUpMenu = () => {
  const namesWork = useNamesWork()
  const { x_subreddit } = useGlobalStore().state
  return (
    <Menu
      boxClass="lookup-box"
      label={<Icon name="search" />}
      aria-label="Look something up"
      title="Look something up"
    >
      <LookUp autoFocus hasIcon />
      {namesWork && (
        <button
          type="button"
          className="option"
          onClick={() => lookUpRandomUser(x_subreddit || 'all')}
        >
          <Icon name="shuffle" small />A random user
        </button>
      )}
    </Menu>
  )
}

const ThemeButton = () => {
  const { shownTheme, setTheme } = useTheme()
  const other = shownTheme === 'dark' ? 'light' : 'dark'
  const label = `Switch to the ${other} theme`
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setTheme(other)}
    >
      <Icon name={shownTheme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

const Header = () => {
  const { openModal } = useContext(ModalContext)
  const isMobile = useIsMobile()
  const extension = useExtensionStatus()
  // known a little later than that it runs
  useRunningExtensionVersion()
  // The strip speaks of one that is too old for this site
  const isRunning = extension === 'running' && extensionSupportsBridge()

  useEffect(() => {
    // Back can show this page as it was left, with a read that leaving cut
    // short
    const onPageShow = e => {
      const { storedPage, loading } = useGlobalStore.getState().state
      if (e.persisted && storedPage && loading) {
        window.location.reload()
      }
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  return (
    <header className="site-header">
      <div className="in">
        <Link to="/" className="home" aria-label="Reveddit, home">
          <SiteName size={isMobile ? 25 : 28} />
        </Link>
        <nav className="site-nav" aria-label="Site">
          {isRunning && !isMobile && (
            <Menu
              buttonClass="running-chip"
              boxClass="why-box"
              label={
                <>
                  <Icon name="check" small />
                  Extension on
                  <Icon name="down" small />
                </>
              }
            >
              <div className="why-text">
                <RunningExtension />
              </div>
            </Menu>
          )}
          <Link to="/about/faq/">F.A.Q.</Link>
          <Link to="/add-ons/" className="add-ons">
            Add-ons
          </Link>
          <LookUpMenu />
          <button
            type="button"
            aria-label="Settings"
            title="Settings"
            onClick={() => openModal({ hash: 'settings' })}
          >
            <Icon name="gear" />
          </button>
          <ThemeButton />
        </nav>
      </div>
    </header>
  )
}

export default Header
