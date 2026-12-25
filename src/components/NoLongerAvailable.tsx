import React from 'react'
import { getCustomClientID } from 'utils'
import { EmptyBox } from 'components/LoadState'
import { LookUp } from 'components/LookUp'
import { SettingsButton } from 'components/Problem'

// Lists that came from an archive that closed, or from something that Reddit
// has stopped giving out. Trying again doesn't bring them back.

const KeyLine = () =>
  getCustomClientID() ? (
    <p>
      It works only with a Reddit API key, and Reddit didn't take yours. You can
      check it in <SettingsButton />.
    </p>
  ) : (
    <p className="aside">
      It still works with a Reddit API key of your own, added in{' '}
      <SettingsButton />. Reddit no longer issues new keys.
    </p>
  )

export const NoLongerAvailable = ({
  who = '',
  title = 'This list is no longer available',
  worksWithKey = false,
  children,
}: {
  who?: string
  title?: string
  worksWithKey?: boolean
  // what it was, why it is gone, and what there is instead
  children: React.ReactNode
}) => (
  <EmptyBox who={who} icon="hidden" title={title} actions={<LookUp />}>
    {children}
    {worksWithKey && <KeyLine />}
  </EmptyBox>
)

// Pushshift was the archive most of them came from
export const FROM_PUSHSHIFT =
  'It came from Pushshift, an archive of Reddit that is no longer open to the public.'

export default NoLongerAvailable
