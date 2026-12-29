import React from 'react'
import { useIsMobile } from 'hooks/mobile'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { Icon } from 'components/ui/Icon'
import { WhyButton } from 'components/WhyExtension'
import { ExtensionState } from 'pages/about/parts'

export const Hero = () => {
  const isMobile = useIsMobile()
  const extension = useExtensionStatus()
  return (
    <section className="hero">
      <h1>Know when your Reddit comments are secretly removed</h1>
      <p>
        Moderators can remove your comments without telling you. They still look
        normal to you, but nobody else sees them.
      </p>
      <div className="act">
        <ExtensionState
          // a laptop's header says so, a phone's has no room for it
          whenRunning={
            isMobile && (
              <span className="state ok">
                <Icon name="check" />
                Reveddit Real-Time is running
              </span>
            )
          }
        />
        {extension !== 'running' && <WhyButton />}
      </div>
    </section>
  )
}

export default Hero
