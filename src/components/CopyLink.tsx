import React from 'react'
import { Icon } from 'components/ui/Icon'
import { CopyButton } from 'components/ui/Links'

// The address of this page, with its filters
export const CopyLink = () => (
  <CopyButton
    className="btn small text"
    path={window.location.pathname + window.location.search}
  >
    <Icon name="link" small />
    Copy link
  </CopyButton>
)

export default CopyLink
