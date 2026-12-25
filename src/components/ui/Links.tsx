import React from 'react'
import { www_reddit, old_reddit } from 'api/reddit'
import ModalContext from 'contexts/modal'
import { copyToClipboard, getUrlWithTimestamp, jumpToHash } from 'utils'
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

export const SamePageHashLink = ({
  id,
  children,
  onClick = () => {},
  ...props
}) => {
  const hash = '#' + id
  return (
    <Link
      to={hash}
      onClick={() => {
        jumpToHash(hash)
        onClick()
      }}
      {...props}
    >
      {children}
    </Link>
  )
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
