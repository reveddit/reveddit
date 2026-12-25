import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useIsMobile } from 'hooks/mobile'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { Icon } from 'components/ui/Icon'
import { NewWindowLink } from 'components/ui/Links'
import {
  FULL_STORY_PATH,
  RunningExtension,
  WHY_TITLE,
} from 'components/WhyExtension'

export const REPORT_URL = 'https://feedback.reveddit.com/report'

const reportLink = (
  <NewWindowLink href={REPORT_URL}>Report a problem</NewWindowLink>
)

// Under a list: what someone in trouble looks for
const ShortFooter = () => (
  <footer className="site-footer">
    <Link to="/about/faq/">F.A.Q.</Link>
    <Link to={FULL_STORY_PATH}>{WHY_TITLE}</Link>
    {reportLink}
    <Link to="/about/contact/">Contact</Link>
  </footer>
)

// The home page and the F.A.Q. have all of it
export const FullFooter = () => (
  <footer className="site-footer">
    <Link to="/about/faq/">F.A.Q.</Link>
    <Link to={FULL_STORY_PATH}>{WHY_TITLE}</Link>
    {reportLink}
    <Link to="/add-ons/">Add-ons</Link>
    <Link to="/about/contact/">Contact</Link>
    <Link to="/about/extension-privacy/">Privacy</Link>
    <Link to="/about/donate/">Donate</Link>
    <NewWindowLink href="https://ghostedwatch.com">GhostedWatch</NewWindowLink>
    <NewWindowLink href="https://github.com/reveddit/reveddit">
      GitHub
    </NewWindowLink>
    <NewWindowLink href="https://twitter.com/rhaksw">X</NewWindowLink>
    <NewWindowLink href="https://removed.substack.com">
      removed.substack.com
    </NewWindowLink>
  </footer>
)

// On a laptop the header says that the extension runs. A phone's header has no
// room for it, so it stands at the end of the pages that load through it.
const RunningFold = () => {
  const isMobile = useIsMobile()
  const isRunning = useExtensionStatus() === 'running'
  const { pathname } = useLocation()
  if (!isMobile || !isRunning || !/^\/[yv]\//.test(pathname)) {
    return null
  }
  return (
    <details className="running-fold">
      <summary>
        <Icon name="check" small />
        Reveddit Real-Time is running
        <Icon name="down" small />
      </summary>
      <div className="why-text">
        <RunningExtension />
      </div>
    </details>
  )
}

export const Footer = () => (
  <>
    <RunningFold />
    <ShortFooter />
  </>
)

export default Footer
