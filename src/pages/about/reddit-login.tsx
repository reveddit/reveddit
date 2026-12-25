import React from 'react'
import { Link } from 'react-router-dom'
import Time from 'components/common/Time'
import { NewWindowLink } from 'components/ui/Links'
import { Article } from 'pages/about/parts'

const About_redditLogin = () => (
  <Article
    title="Reddit's login screen and the Reveddit extension"
    date={<Time created_utc={1793318400} />}
  >
    <p>
      Reddit{' '}
      <NewWindowLink reddit="/user/spez/comments/1xiupm0/about_that_login_screen/">
        announced
      </NewWindowLink>{' '}
      that it is becoming a mostly logged-in site. It will test the change first
      in some countries outside the U.S.
    </p>
    <h2>Why the extension needs a second account</h2>
    <p>
      Reddit shows you your own removed posts and comments as if nothing
      happened. So the <Link to="/add-ons/direct">Reveddit extension</Link>{' '}
      checks your content the way other people see it. It has done that by
      looking at your profile without your login. Where Reddit asks for a login
      before it shows a profile, the extension looks through a second Reddit
      account instead.
    </p>
    <h2>About the second account</h2>
    <p>
      It only reads: it never posts, votes or joins anything. You sign in to it
      on Reddit's own login page, so your password stays with Reddit. Use an
      account that isn't your main one, isn't a moderator where you post, and
      that you haven't blocked, so it sees what everyone else sees. You can
      connect or disconnect it in the extension's options.
    </p>
    <h2>If something looks wrong</h2>
    <p>
      Use <b>report a problem</b> at the bottom of the extension's popup. It
      opens a short form, which shows how to send the extension's diagnostic log
      along.
    </p>
  </Article>
)

export default About_redditLogin
