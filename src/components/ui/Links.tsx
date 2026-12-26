import React, { useEffect, useState } from 'react'
import { www_reddit, old_reddit } from 'api/reddit'
import ModalContext from 'contexts/modal'
import { copyToClipboard, getUrlWithTimestamp } from 'utils'
import { Icon } from 'components/ui/Icon'
import { showToast } from 'components/ui/Toast'
import { Link } from 'react-router-dom'

export const NewWindowLink = ({
  children,
  reddit = '',
  short = false,
  old = false,
  redesign = false,
  ...props
}) => {
  let href
  if (reddit) {
    if (old) {
      href = old_reddit
    } else if (redesign) {
      href = 'https://new.reddit.com'
    } else if (short) {
      href = 'https://redd.it'
    } else {
      href = www_reddit
    }
    href += reddit
  } else {
    href = props.href
  }
  return (
    <a href={href} target="_blank" rel="noopener" {...props}>
      {children}
    </a>
  )
}

// In a dialog, the link takes the place of the dialog's entry in the history
// (hooks/useBackToClose.ts), so Back leads to the page under it
export const LinkWithCloseModal = ({ children, to }) => {
  const { followLink } = React.useContext(ModalContext)
  const isInDialog = Boolean(followLink)
  return (
    <Link
      to={to}
      replace={isInDialog}
      onClick={e => {
        const opensElsewhere = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
        if (isInDialog && !opensElsewhere) {
          followLink()
        }
      }}
    >
      {children}
    </Link>
  )
}

export const RedditOrLocalLink = ({
  children,
  reddit = '',
  to = '',
  ...rest
}) => {
  if (reddit) {
    return (
      <NewWindowLink reddit={reddit} {...rest}>
        {children}
      </NewWindowLink>
    )
  } else if (to) {
    return <LinkWithCloseModal to={to}>{children}</LinkWithCloseModal>
  }
  return null
}

export const copyLink = (path: string, said = 'Link copied') => {
  copyToClipboard(window.location.origin + path)
  showToast(said)
}

// Copies the text, or a link to a page of this site, and says so
export const CopyButton = ({
  text = '',
  path = '',
  useTimestamp = false,
  said = 'Link copied',
  className = 'btn small',
  children = 'Copy link',
}: {
  text?: string
  path?: string
  useTimestamp?: boolean
  said?: string
  className?: string
  children?: React.ReactNode
}) => {
  const copy = () => {
    if (useTimestamp) {
      copyToClipboard(getUrlWithTimestamp())
    } else {
      copyToClipboard(text || window.location.origin + path)
    }
    showToast(said)
  }
  return (
    <button type="button" className={className} onClick={copy}>
      {children}
    </button>
  )
}

const COPIED_MS = 1500

// Only the icon, which copies a link to a page of this site and says so beside
// itself. The label is for screen readers, and for the mouse.
export const CopyLinkIcon = ({
  path,
  label,
}: {
  path: string
  label: string
}) => {
  // How many times it was used, until its word goes away again
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!count) {
      return undefined
    }
    const hiding = window.setTimeout(() => setCount(0), COPIED_MS)
    return () => window.clearTimeout(hiding)
  }, [count])
  const copy = () => {
    copyToClipboard(window.location.origin + path)
    setCount(count => count + 1)
  }
  return (
    <div className="copy-link">
      <button
        type="button"
        className="icon-button"
        aria-label={label}
        title={label}
        onClick={copy}
      >
        <Icon name="link" />
      </button>
      <span role="status">
        {count > 0 && (
          <span className="copied" key={count}>
            Copied
          </span>
        )}
      </span>
    </div>
  )
}
