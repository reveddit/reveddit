import React from 'react'
import { NewWindowLink } from 'components/ui/Links'

export const TwitterLink = ({ children, ...props }) => {
  return (
    <NewWindowLink href="https://twitter.com/rhaksw" {...props}>
      {children}
    </NewWindowLink>
  )
}
