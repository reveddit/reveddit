import React from 'react'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { InstallLinks } from 'components/ui/Extensions'
import { LinkWithCloseModal } from 'components/ui/Links'
import { FULL_STORY_PATH, WHY_TITLE } from 'components/WhyExtension'

const Welcome = () => {
  const isRunning = useExtensionStatus() === 'running'
  return (
    <>
      <p>
        Did you know Reddit shows people their own removed comments as if they
        were not removed? Reveddit Real-Time tells you when it happens to yours.
      </p>
      {!isRunning && (
        <div className="actions">
          <InstallLinks />
        </div>
      )}
      <p>
        <LinkWithCloseModal to={FULL_STORY_PATH}>
          {WHY_TITLE}
        </LinkWithCloseModal>
      </p>
    </>
  )
}

export default Welcome
