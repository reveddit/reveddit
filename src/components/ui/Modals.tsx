import React from 'react'
import ModalContext from 'contexts/modal'

// The "?" on a label, or words that ask the same: a click opens what it means
export const HelpButton = ({
  title,
  content = null,
  hash = '',
  className = '',
  children = undefined,
}: {
  title?: string
  content?: React.ReactNode
  hash?: string
  className?: string
  children?: React.ReactNode
}) => {
  const { openModal } = React.useContext(ModalContext)
  return (
    <button
      type="button"
      className={className || (children ? 'link-button' : 'help')}
      aria-label={children ? undefined : `Help: ${title}`}
      onClick={() => openModal({ title, content, hash })}
    >
      {children || '?'}
    </button>
  )
}
