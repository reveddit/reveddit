import React from 'react'
import { NewWindowLink } from 'components/ui/Links'
import { Article } from 'pages/about/parts'

const About_contact = () => (
  <Article title="Contact">
    <h2>Feedback</h2>
    <ul>
      <li>
        <NewWindowLink href="https://github.com/reveddit/reveddit">
          github.com/reveddit/reveddit
        </NewWindowLink>
      </li>
    </ul>

    <h2>Credits</h2>
    <p>
      Created by{' '}
      <NewWindowLink href="https://github.com/rhaksw/">
        Robert Hawkins
      </NewWindowLink>{' '}
      using:
    </p>
    <ul>
      <li>
        <NewWindowLink href="https://github.com/JubbeArt/removeddit">
          Removeddit
        </NewWindowLink>{' '}
        by Jesper Wrang
      </li>
      <li>
        <NewWindowLink reddit="/r/pushshift/">Pushshift</NewWindowLink> by Jason
        Baumgartner
      </li>
    </ul>

    <h2 id="privacy">Privacy</h2>
    <p>
      <NewWindowLink href="https://www.iubenda.com/privacy-policy/61036703">
        Privacy Policy
      </NewWindowLink>
    </p>
  </Article>
)

export default About_contact
