import React from 'react'
import { Icon } from 'components/ui/Icon'
import { ExtensionState } from 'pages/about/parts'

export const Hero = () => (
  <section className="hero">
    <h1>Know when your Reddit comments are secretly removed</h1>
    <p>
      Moderators can remove your comments without telling you. They still look
      normal to you, but nobody else sees them.
    </p>
    <div className="act">
      <ExtensionState
        whenRunning={
          <span className="state ok">
            <Icon name="check" />
            Reveddit Real-Time is running
          </span>
        }
      />
    </div>
  </section>
)

export default Hero
