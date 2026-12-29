import React from 'react'
import { Icon, IconName } from 'components/ui/Icon'

// What to know about the comments below
const Note = ({
  icon,
  children,
}: {
  icon: IconName
  children: React.ReactNode
}) => (
  <div className="note-line">
    <Icon name={icon} small />
    <span>{children}</span>
  </div>
)

export default Note
