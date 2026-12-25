import React from 'react'
import { Icon } from 'components/ui/Icon'

// The parts of an address that say where in a long list its page begins
const PARAMS = ['before', 'after', 'rate_less', 'rate_more']

export const clearPaginationParams = queryParams => {
  for (const name of PARAMS) {
    queryParams.delete(name)
  }
}

// At the end of a list that goes on: the way back and the way on
export const Pages = ({
  back = '',
  backText = 'Previous',
  next = '',
  nextText = 'Next',
  children = null,
}: {
  back?: string
  backText?: string
  next?: string
  nextText?: string
  // between the two
  children?: React.ReactNode
}) =>
  (back || next || children) && (
    <nav className="pages" aria-label="Pages of this list">
      {back && (
        <a className="btn" href={back}>
          <Icon name="left" small />
          {backText}
        </a>
      )}
      {children}
      {next && (
        <a className="btn next" href={next}>
          {nextText}
          <Icon name="left" small />
        </a>
      )}
    </nav>
  )
