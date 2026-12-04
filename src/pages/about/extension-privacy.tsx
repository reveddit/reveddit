import React from 'react'
import { Link } from 'react-router-dom'
import { InternalPage } from 'components/Misc'
import { NewWindowLink } from 'components/ui/Links'
import { ContentWithHeader, Row } from 'pages/about'

const title = 'Reveddit Real-Time extension privacy'

// Linked from the browser stores' privacy-policy fields, not from the site
const About_extensionPrivacy = props => {
  return (
    <InternalPage props={props}>
      <Row>
        <ContentWithHeader header={title}>
          <p
            style={{
              color: 'var(--text-secondary)',
              marginTop: '-4px',
              fontSize: '0.9em',
            }}
          >
            Last updated December 4, 2026
          </p>
          <p>
            This covers the <Link to="/add-ons/direct">Reveddit Real-Time</Link>{' '}
            browser extension. The reveddit.com website has its own{' '}
            <Link to="/about/contact/#privacy">privacy policy</Link>.
          </p>
          <h3>What it keeps, in your browser</h3>
          <ul>
            <li>Your settings.</li>
            <li>Your Reddit username, and any others you subscribe to.</li>
            <li>
              The posts and comments it checks for you, with their text and a
              history of what happened to them.
            </li>
            <li>
              A copy of your Reddit cookies, login included, so its checks keep
              working. It puts back any your browser loses, and gives a login
              that would end with the browser session the expiry stored in it.
            </li>
            <li>
              If you connect one, the Reddit cookies of a second account it
              checks through, login included.
            </li>
            <li>
              The cookies Reddit gives its logged-out checks, which it sends
              back on the next ones, as a logged-out browser does. They're
              Reddit's logged-out cookies, not your login, and they're kept
              apart from your browser's.
            </li>
            <li>
              A diagnostic log of its checks. Copies of it leave out your
              username unless you include it, and list the ids of your recent
              posts and comments unless you hide them.
            </li>
          </ul>
          <h3>Where it goes</h3>
          <ul>
            <li>
              Your Reddit logins, and the logged-out cookies of its checks, are
              only ever sent to reddit.com, to read Reddit as you, as your
              second account, or logged out.
            </li>
            <li>
              Your settings, the usernames and items you follow, and each item's
              status and recent changes use your browser's own sync, if you have
              it turned on.
            </li>
            <li>
              Reveddit pages you open can ask the extension to load Reddit data
              for them. It reads that data with your Reddit login, and hands the
              data, never the login, to the page in your browser.
            </li>
            <li>
              The extension downloads a small settings file from reveddit.com.
              Besides asking Reddit about the items it checks, it sends nothing
              about you to Reveddit or anyone else on its own: no analytics and
              no tracking. Links you open to reveddit.com carry the ids or
              username they show.
            </li>
            <li>
              The diagnostic log only leaves your browser if you copy it
              yourself, for example into a problem report.
            </li>
          </ul>
          <h3>Comments you read</h3>
          <p>
            The extension can keep a private copy of the comments you read on
            Reddit threads, if you turn it on in its options. The copy stays in
            your browser, in the extension's own storage. It is never sent to
            reveddit.com, to the developer or to anyone else, and reveddit.com
            can't read it. It holds each comment's words, author, score and
            time, and which threads you read and when. A copy goes once you
            haven't seen its comment for 30 days (or 7 or 90, as you choose),
            and the copies are kept under about 250 MB. Clearing your browser's
            history or site data doesn't remove them: use "clear saved comments"
            in the extension's options. Keeping them makes no extra requests to
            Reddit. When a thread you open no longer shows a comment you read,
            the extension reads that comment's own page on Reddit, logged out
            and with no cookies, a few at a time, to tell a moderator's removal
            from its author's deletion.
          </p>
          <h3>Removing it</h3>
          <p>
            Disconnecting the second account in the extension's options deletes
            its saved login. Uninstalling the extension removes what it stored
            in its own storage. A synced copy may stay with your browser account
            and come back if you reinstall. Cookies it put back, and small flags
            it set in the storage of reddit.com and reveddit.com pages, stay.
          </p>
          <p>
            In Chrome and Edge, the feedback form that opens after you uninstall
            it has its browser question filled in: your browser's name and
            version, your system and the extension's version. Google, which
            hosts the form, receives that with the page. Reveddit gets it only
            if you send the form, and you can change or clear it first.
          </p>
          <h3>Questions</h3>
          <p>
            Ask on{' '}
            <NewWindowLink href="https://github.com/reveddit/real-time-extension/issues">
              GitHub
            </NewWindowLink>
            .
          </p>
        </ContentWithHeader>
      </Row>
    </InternalPage>
  )
}

export default About_extensionPrivacy
