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
            Last updated December 24, 2026
          </p>
          <p>
            This covers the <Link to="/add-ons/direct">Reveddit Real-Time</Link>{' '}
            browser extension. The reveddit.com website has its own{' '}
            <Link to="/about/contact/#privacy">privacy policy</Link>.
          </p>
          <h3>What it keeps, in your browser</h3>
          <ul>
            <li>Your settings.</li>
            <li>Your Reddit username, and any others you follow or watch.</li>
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
              data, never the login, to the page in your browser. A thread,
              profile or community page can also ask which removed comments on
              it the extension kept copies of, and asks for a copy's words only
              when you click to show it, as described below.
            </li>
            <li>
              The extension downloads a small settings file from reveddit.com.
              Besides asking Reddit about the items it checks and the people you
              watch, it sends nothing about you to Reveddit or anyone else on
              its own: no analytics and no tracking. Links you open to
              reveddit.com carry the ids or username they show.
            </li>
            <li>
              The diagnostic log only leaves your browser if you send it with a
              problem report or copy it yourself. A note you copy for the author
              of a removed post or comment goes only where you paste it.
            </li>
          </ul>
          <h3>Posts and comments you read</h3>
          <p>
            The extension can keep a private copy of the posts and comments you
            read on Reddit, if you turn it on in its options. It keeps them from
            threads, from a community's pages of posts and old Reddit's page of
            its newest comments, and from profile pages if you turn that on too,
            or those of people you watch. The copies stay in your browser, in
            the extension's own storage, and never leave it: they are never sent
            to the developer, to any reveddit server or to anyone else. A
            reveddit.com page open in your browser can show you a removed
            comment's copy only as described below. The copies hold each post's
            title, link and text and each comment's words, with the author,
            community, score and time of each, and which threads, community
            pages and profiles you read and when. Private and incognito windows
            keep none. The copies are kept under about 250 MB in all. Copies of
            posts and comments later found removed stay even if you don't see
            them again, in up to 50 MB of that space. Any other copy goes once
            you haven't seen it for 30 days (or 7 or 90, as you choose).
            Clearing your browser's history or site data doesn't remove them:
            clear them in the extension's options, or forget a single copy, or
            all of a watched person's, on its removals page.
          </p>
          <p>
            A reveddit.com thread, profile or community page you open can ask
            the extension which of the removed comments it shows you have copies
            of. So the page learns which of them you read, or, on the profile of
            someone you watch, which ones the extension kept. Those comments get
            a button there, and the page asks the extension for a copy's words
            only when you click its button. The extension answers for the page
            your tab's address shows when it's asked, so code running on
            reveddit.com could ask without a click, or change that address to
            ask about another page. Nothing is stored on any reveddit server. In
            private and incognito windows and Firefox's container tabs, and
            while keeping copies is off, the extension answers as if it kept
            nothing, so its answer doesn't say which case it is. A container tab
            still shows as one, since the extension doesn't load Reddit data for
            pages in container tabs.
          </p>
          <p>
            Keeping what you read makes no extra requests to Reddit. When a page
            you open no longer shows a post or comment you read, the extension
            reads that post's or comment's own page on Reddit, a few at a time,
            to tell a moderator's removal from its author's deletion: as your
            second account if one is connected, otherwise with your Reddit
            login, or logged out if you have none. If its author deleted it, the
            extension deletes the copy's words and author.
          </p>
          <p>
            You can also choose people to watch. The extension then reads each
            one's newest posts and comments about 4 times a day, signed in: as
            your second account if one is connected, otherwise with your login.
            It keeps them with your copies, shown only once moderators or Reddit
            remove them, checks any that disappear as above, and looks again at
            each removal found about once a week. With a second account, it also
            reads their newest comments with your own login once a day, to check
            that Reddit still shows them to you. The people you watch, like the
            copies, stay in this browser and never sync. If Reddit stops showing
            a watched person's profile, the extension pauses the watch, and
            tries again 1 to 4 times a day until the profile is back. Meanwhile
            it still keeps what you read of theirs in threads and communities,
            as it does anyone's. The removals already found stay, and everything
            else it kept of theirs stays for the days you chose. If Reddit shows
            that one of you blocked the other, everything but those removals is
            deleted, and the extension reads and keeps nothing more of theirs
            until you start again.
          </p>
          <h3>Problem reports</h3>
          <ul>
            <li>
              From version 0.0.6.5, "Report a problem" opens a form on
              feedback.reveddit.com with some details filled in: the extension's
              version, your browser, and the diagnostic log, which lists the ids
              of your recent posts and comments. They never include your
              username or login, but anyone can find your username from those
              ids.
            </li>
            <li>
              The details stay in your browser until you press Send. You can see
              all of them on the form first, hide the ids, or leave the details
              out.
            </li>
            <li>
              A private report, and anything you add to it, is stored by the
              form's site, on Cloudflare, and filed as an issue in a private
              GitHub repository that only the developer can see.
            </li>
            <li>
              A public report is a GitHub issue you post yourself, which anyone
              can read. The ids are left out of it.
            </li>
          </ul>
          <h3>Removing it</h3>
          <p>
            Disconnecting the second account in the extension's options deletes
            its saved login. Uninstalling the extension removes what it stored
            in its own storage. A synced copy may stay with your browser account
            and come back if you reinstall. Cookies it put back, and small flags
            it set in the storage of reddit.com and reveddit.com pages, stay.
          </p>
          <p>
            After you uninstall it, your browser opens a page on
            feedback.reveddit.com that asks why. Opening it only adds one to a
            count. If you answer, Reveddit keeps your answer with the time, your
            browser's name and version, your system, the extension's version
            (not in Firefox) and whether you press its link to add the extension
            back, plus any words or email you add. The email is only used to
            reply to you.
          </p>
          <p>
            Versions 0.0.6.4 and older open a form on Google's site instead. In
            Chrome and Edge, Google receives your browser's name and version,
            your system and the extension's version with that page. Reveddit
            gets them only if you send the form.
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
