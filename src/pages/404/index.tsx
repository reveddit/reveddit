import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { FULL_STORY_PATH, WHY_TITLE } from 'components/WhyExtension'

export const NotFound = () => {
  useEffect(() => {
    document.title = 'Page not found'
  }, [])
  return (
    <EmptyBox
      icon="search"
      title="There is no page at this address"
      actions={<LookUp />}
    >
      <p>
        Look something up, or go to the <Link to="/">home page</Link>, the{' '}
        <Link to="/about/faq/">F.A.Q.</Link> or{' '}
        <Link to={FULL_STORY_PATH}>{WHY_TITLE}</Link>
      </p>
    </EmptyBox>
  )
}

export default NotFound
