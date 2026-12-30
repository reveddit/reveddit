import React from 'react'
import { Link } from 'react-router-dom'
import { MessageMods } from 'components/Misc'
import Time from 'components/common/Time'
import { TwitterLink } from 'components/common/svg'
import { ExtensionLink } from 'components/ui/Extensions'
import { NewWindowLink } from 'components/ui/Links'
import { HelpButton } from 'components/ui/Modals'
import { FULL_STORY_PATH } from 'components/WhyExtension'
import { LOOK_FOR_COPY } from 'data_processing/RestoreComment'
import { bookmarklet, Notification } from 'pages/about/AddOns'
import TwoViews from 'pages/about/home/TwoViews'

const pinPostLink =
  '/user/me/submit?title=See+which+comments+of+yours+have+been+removed&url=https%3A%2F%2Fwww.reveddit.com%2Fabout%2F'

// To another answer on this page. Some are only a number, so the title says
// which question it leads to.
const AnswerLink = ({ id, children }) => {
  const { question } = ANSWERS[id]
  return (
    <Link
      to={`#${id}`}
      title={
        typeof question === 'string' && question !== children
          ? question
          : undefined
      }
    >
      {children}
    </Link>
  )
}

// What someone wrote elsewhere, with a link to it
const Mention = ({
  title,
  created_utc,
  quote = '',
  timePrefix = '',
  timeSuffix = '',
  archive = '',
  to = '',
  ...address
}: {
  title: string
  created_utc: number
  quote?: string
  timePrefix?: string
  timeSuffix?: string
  archive?: string
  to?: string
  href?: string
  reddit?: string
}) => (
  <li>
    {to ? (
      <Link to={to}>{title}</Link>
    ) : (
      <NewWindowLink {...address}>{title}</NewWindowLink>
    )}
    {archive && (
      <>
        {' '}
        (<NewWindowLink href={archive}>archive</NewWindowLink>)
      </>
    )}
    {quote && <i>...{quote}</i>}
    <span className="when">
      {timePrefix}
      <Time created_utc={created_utc} />
      {timeSuffix}
    </span>
  </li>
)

const publicmodlogs = (
  <NewWindowLink reddit="/user/publicmodlogs">u/publicmodlogs</NewWindowLink>
)
const ask_for_log_message = (
  <MessageMods
    message_subject="Will you show context for removed content?"
    message_body={
      'Dear mods,\n\n' +
      'Would you make your mod log public, so that users can see the context of removed content? To do so, add u/publicmodlogs as a moderator with no permissions.\n\n' +
      'Thank you.'
    }
  >
    pre-filled message
  </MessageMods>
)
const suppressedRemovalNoticeLink =
  '/r/ModSupport/comments/e6llgl/sorry_this_post_was_removed_by_reddits_spam/f9rbryk/'
const id_doesntSayPostRemoved = 'reddit-does-not-say-post-removed'
const old_removed_post =
  '/r/ProgrammerHumor/comments/9emzhp/turk_tv_found_the_reason_for_chromes_memory_usage/'
const botban = (
  <NewWindowLink reddit="/r/AutoModerator/wiki/library#wiki_user_bot_ban_list">
    "bot ban"
  </NewWindowLink>
)

const HELP = 'https://support.reddithelp.com/hc/en-us/articles/'
const POST_REMOVAL_PUSH = HELP + '56522817019156-Changelog-December-10-2026'
const LATER_REPLY_NOTICES = HELP + '53416317564820-Changelog-September-10-2026'

const removed_replies_key = 'removed-replies'
const removed_replies = {
  question: 'How can I see replies to me that were removed?',
  content: (
    <>
      <p>
        On{' '}
        <NewWindowLink reddit="/settings/emails">
          reddit.com/settings/emails
        </NewWindowLink>{' '}
        turn on "Replies to your comments" and "Comments on your posts". You may
        need to first uncheck "Unsubscribe from all emails" at the bottom.
        Reddit then emails you the content and author of each reply, so you
        still have them after a moderator removes it.
      </p>
      <p>
        Some replies never reach you. Since September 2026, Reddit{' '}
        <NewWindowLink href={LATER_REPLY_NOTICES}>
          waits a few seconds
        </NewWindowLink>{' '}
        before it notifies you in subreddits that use its content filters. If a
        filter removes the reply in that time, you get no notification and no
        email.
      </p>
      <p>
        To stop the notifications for one post, turn them off under the "..." on
        new Reddit, or hit "disable inbox replies" on old Reddit. That stops the
        emails too.
      </p>
      <p>
        When a notification leads to a page that says "That Comment Is Missing"
        or "there doesn't seem to be anything here", the reply may have been
        removed before you opened it. The email may still have its words.
      </p>
    </>
  ),
}
const see_also_removed_replies = (
  <p>
    See also:{' '}
    <AnswerLink id={removed_replies_key}>{removed_replies.question}</AnswerLink>
  </p>
)

export interface Answer {
  question: React.ReactNode
  content: React.ReactNode
}

// Each one's name is also its address: /about/faq/#errors
export const ANSWERS: Record<string, Answer> = {
  description: {
    question: 'What is this?',
    content: (
      <>
        <p>
          Reveddit shows what was removed on Reddit. It does not show what
          people deleted themselves.
          <AnswerLink id="user-deleted">
            <sup>1</sup>
          </AnswerLink>
        </p>
        <p>
          To use it, install <ExtensionLink />, a free extension for Chrome,
          Edge and Firefox. It watches your account and tells you when a comment
          or post of yours is removed.
        </p>
        <p>
          This website needs the extension too. With it, change{' '}
          <code>reddit</code> to <code>reveddit</code> in the address of a page
          on Reddit, and that page opens here. (Just plain <code>revddit</code>{' '}
          redirects here too.)
        </p>
        <p>
          Where transparency exists through the use of Reveddit, users are more
          compliant and mods are less abusive. The community plays a more active
          role, and users are given a chance to either alter behavior or migrate
          elsewhere.
        </p>
      </>
    ),
  },
  need: {
    question: 'Why should I install the extension?',
    content: (
      <>
        <p>
          Because Reddit doesn't tell you when a moderator removes your comment.
          It keeps showing you the comment as if nothing happened, but other
          people can't read it.
        </p>
        <TwoViews />
        <p>
          <ExtensionLink /> compares what you see with what everyone else sees,
          and notifies you when something of yours is removed.
        </p>
        <Notification />
        <p>
          The extension can also save what you read, so you still see other
          people's posts and comments after they're removed.
        </p>
      </>
    ),
  },
  true: {
    question: "Is it true that Reddit doesn't tell me?",
    content: (
      <>
        <p>
          Yes, try it! Write any comment in{' '}
          <NewWindowLink reddit="/r/CantSayAnything/about/sticky">
            r/CantSayAnything
          </NewWindowLink>
          . It will be removed, you will not receive a message, and while you
          are logged in it will look as if nothing happened.
        </p>
        <p>
          You can verify this by opening the link to your comment in an
          incognito window or while logged out. Your comment will not appear.
        </p>
        <p>
          Moderators can send you a message about a removal, but they don't have
          to. Reddit itself tells you about some removed posts, but{' '}
          <AnswerLink id={id_doesntSayPostRemoved}>not all of them</AnswerLink>.
        </p>
        <p>
          Moderators may also silently ban users from a subreddit using what
          Reddit's Automoderator docs once called a "shadowban"
          <AnswerLink id="shadowban">
            <sup>2</sup>
          </AnswerLink>{' '}
          and now call a {botban}:
        </p>
        <blockquote>
          With a bot ban, <em>some</em> users won't realize they've been banned.
        </blockquote>
      </>
    ),
  },
  username: {
    question: "Can't I just look up my username?",
    content: (
      <>
        <p>
          Not since September 2025. Until then, comments that moderators removed
          stayed on your public profile, so this website could find them by your
          username alone. Now Reddit shows them only to you and the moderators.
        </p>
        <p>
          The extension can still find them, because it works from your browser,
          signed in to Reddit as you. Your user page here marks the removals the
          extension found. <Link to={FULL_STORY_PATH}>The full story</Link>
        </p>
      </>
    ),
  },
  extension: {
    question: 'Can I be notified of removals?',
    content: (
      <>
        <p>
          Yes, <ExtensionLink /> tells you when a post or comment of yours is
          removed. It can't tell when moderators remove your comments in
          private, quarantined or 18+ subreddits or on 18+ posts, because Reddit
          doesn't show those to everyone.
        </p>
      </>
    ),
  },
  'linker-extension': {
    question: 'How can I switch between sites?',
    content: (
      <>
        <p>
          <ExtensionLink extensionID="linker" /> adds buttons that let you
          alternate between Reddit and Reveddit. Alternatively, you can drag the
          bookmarklet {bookmarklet} to your bookmarks bar. Find{' '}
          <Link to="/add-ons/">more add-ons here</Link>.
        </p>
      </>
    ),
  },
  react: {
    question: 'How do people react?',
    content: (
      <>
        <p>
          Here are some examples of how people react when they discover the way
          Reddit handles removals:
        </p>
        <ul className="mentions">
          <Mention
            reddit="/r/self/comments/1mweelp/the_number_of_silently_deleted_comments_on_reddit/"
            created_utc={1755790629}
            title="r/self"
            quote="It explains why so many of my posts didn't get any traction. A post I made in this very thread was removed."
          />
          <Mention
            archive="https://archive.ph/2qThg"
            href="/v/dataisbeautiful/comments/uoz0dj/oc_graph_of_the_popularity_of_a_post_i_made_about/?ps_after=1652483097%2C1652496777%2C1652514012%2C1652611296&add_user=Spokker..c.new..t1_i8hkwxn..%2CAlaska_Jack..c.new..t1_i8hkreu..%2Cpastdecisions..c.new..t1_i8hr4pm..%2CSoDakZak..c.new..t1_i8hnmz9..%2Cboomer_stoke..c.new..t1_i8g55uw..%2Crhaksw..c.new..t1_i8h0rcz..%2CQueasy-Dingo-8586..c.new..t1_i8hfcx2..%2CKinexity..c.new..t1_i8ii8uk..%2Cdeath_of_gnats..c.new..t1_i8ipe62..%2CMason11987..c.new..t1_i8int54..%2CVenkman_P..c.new..t1_i8ih1sg..%2Creidmrdotcom..c.new..t1_i8dmamu..%2Cbradles0..c.new..t1_i8iv02z..%2Cgratefulyme..c.new..t1_i8csgpm..%2CMaxTHC..c.new..t1_i8jv0pl..%2CLanzus_Longus..c.new..t1_i8jx4j8..%2C4xTHESPEED..c.new..t1_i8k7nqm..%2COk-Hamster5571..c.new..t1_i8j40de..&keywords=-%22%5E%5C%5B%28removed%7Cdeleted%29%5C%5D%24%22&limitCommentDepth=false"
            created_utc={1652469129}
            title="r/dataisbeautiful"
            quote="what is the supposed rationale for making you think a removed post is still live and visible?"
          />
          <Mention
            reddit="/r/InternetIsBeautiful/comments/uomt5z/revedditcom_this_clever_site_will_show_you_how/"
            created_utc={1652429251}
            title="r/InternetIsBeautiful"
            quote="So the mods delete comments, but have them still visible to the writer. How sinister."
          />
          <Mention
            reddit="/r/technology/comments/uqsjgc/social_media_platforms_deny_but_content_creators/i8sysf8/"
            created_utc={1652696015}
            title="r/technology"
            quote="what’s stunning is you get no notification and to you the comment still looks up. Which means mods can set whatever narrative they want without answering to anyone."
          />
          <Mention
            reddit="/r/technology/comments/jp4j76/google_admits_to_censoring_the_world_socialist/gbckafs/?sort=top&limit=500"
            created_utc={1604673578}
            title="r/technology"
            quote="Wow. Can they remove your comment and it still shows up on your side as if it wasn't removed?"
          />
          <Mention
            href="/v/InternetIsBeautiful/comments/jp8xbg/you_can_see_which_commentsposts_of_yours_have/"
            created_utc={1604682454}
            title="r/InternetIsBeautiful"
            quote="Today I learned that the reason noone ever replies to my posts is because they all get removed."
          />
          <Mention
            href="/v/mildlyinfuriating/comments/owm7pj/i_posted_this_on_facebook_and_now_im_banned_for_3/h7ht06g/?ps_after=1627946797,1627966896,1627983960,1627999109,1628847752#t1_h7k144g"
            created_utc={1627950249}
            title="r/mildlyinfuriating"
            quote="Wow. I’ve been on here 12 years and always thought it was a cool place where people could openly share ideas. Turns out it’s more censored than China. Being removed in 3,2,1…"
          />
          <Mention
            reddit="/r/InternetIsBeautiful/comments/oqe6qy/tool_to_see_which_commentsposts_of_yours_have/"
            created_utc={1627082942}
            title="r/InternetIsBeautiful"
            quote="I've got so many comments deleted and they aren't even controversial. That's bizarre."
          />
          <Mention
            reddit="/r/science/comments/duwdco/should_moderators_provide_removal_explanations/f79o1yr/"
            created_utc={1573496256}
            title="r/science"
            quote="Isn't that a no brainer? Feedback makes you better, no feedback discourages you and you don't learn anything."
          />
          <Mention
            to="/#say"
            created_utc={1549684242}
            timeSuffix=" — present"
            title="Selected comments: What people say"
          />
        </ul>
      </>
    ),
  },
  shadowban: {
    question: 'What is a shadowban?',
    content: (
      <>
        <p>
          A shadowban hides all of a user's content from public view without
          alerting them to the ban. It can be applied within a given subreddit
          by that group's moderators, or site-wide by Reddit admins.
        </p>
        <p>
          Reveddit can indicate both subreddit-based and site-wide shadowbans.
          Moderators may tell you that subreddits can't shadowban, but they can.
          On your own page, a subreddit shadowban looks like{' '}
          <NewWindowLink href="https://archive.ph/ktKp1">this</NewWindowLink>,
          where all content for one subreddit is removed. In some cases it may
          indicate that you don't meet certain subreddit requirements, such as
          karma, age, and having a verified email.
        </p>
        <p>
          When Reddit shadowbans your whole account, your own page here says
          that only you can see it. For someone else's account it says "deleted
          or shadowbanned", because Reddit gives the same answer for both.
        </p>
        <p>
          In 2020, Reddit's Automoderator documentation was changed to refer to
          the subreddit shadowban as a {botban}.
        </p>
        <p>
          Examples of site-wide shadowbanned users may be found in{' '}
          <NewWindowLink reddit="/r/ShadowBan">r/ShadowBan</NewWindowLink>.
          After a period of time, Reddit may suspend shadowbanned accounts.
          Places where Reddit has addressed the topic include:
        </p>
        <ul>
          <li>
            July, 2015:{' '}
            <NewWindowLink reddit="/r/self/comments/3ey0fv/on_shadowbans">
              On shadowbans.
            </NewWindowLink>
          </li>
          <li>
            November, 2015:{' '}
            <NewWindowLink reddit="/r/announcements/comments/3sbrro/account_suspensions_a_transparent_alternative_to">
              Account suspensions: A transparent alternative to shadowbans
            </NewWindowLink>
          </li>
        </ul>
      </>
    ),
  },
  javascript: {
    question: 'Why is javascript required?',
    content: (
      <>
        <p>
          Your browser puts this site's pages together itself. That keeps the
          site cheap to run.
        </p>
      </>
    ),
  },
  'user-deleted': {
    question: 'Does Reveddit show user-deleted content?',
    content: (
      <>
        <p>User-deleted content never appears on Reveddit user pages.</p>
        <p>
          An exception was made for titles and links of user-deleted submissions
          on thread pages. That means someone would need the link to the content
          in order to see the title and user-submitted URL, and it still would
          not show the username. User pages never show any user-deleted content.
          Titles and links provide basic context necessary to review
          discussions. When Reddit no longer gives out the title or link of such
          a post, Reveddit doesn't look for them anywhere else.
        </p>
        <p>Please note,</p>
        <ul>
          <li>
            Only Reddit's <code>delete</code> button removes content from
            Reveddit. A moderator can also use the <code>remove</code> button on
            their own content in subs they moderate. In that case the content
            will still appear on Reveddit.
          </li>
          <li>
            If a moderator removes a comment, and then later the author deletes
            the comment, that comment will not appear on Reveddit user pages and
            may still appear in Reveddit threads. The Reddit API does not have a
            way to show when authors delete mod-removed comments.
          </li>
        </ul>
      </>
    ),
  },
  [id_doesntSayPostRemoved]: {
    question:
      'Reddit does not tell me my post is removed. Why does Reveddit say it is?',
    content: (
      <>
        <p>
          <ExtensionLink /> puts a notice on your removed posts, on both old and
          new Reddit.
        </p>
        <p>
          Reddit itself tells you in two ways, and both leave out some posts.
        </p>
        <p>
          <b>A push notification.</b> Since December 2026, Reddit{' '}
          <NewWindowLink href={POST_REMOVAL_PUSH}>sends one</NewWindowLink> when
          moderators remove your post. It sends none when:
        </p>
        <ul>
          <li>they added a removal reason.</li>
          <li>AutoModerator or Reddit removed the post.</li>
          <li>the post or your account is marked as spam.</li>
          <li>the subreddit is 18+.</li>
        </ul>
        <p>
          <b>A notice on the post's own page.</b> It is missing when:
        </p>
        <ul>
          <li>
            you use <code>old.reddit.com</code>, which doesn't show these
            notices.
          </li>
          <li>
            Reddit's spam filter removed the post a short while ago. In 2019,
            Reddit{' '}
            <NewWindowLink reddit={suppressedRemovalNoticeLink}>
              planned to hold back that notice
            </NewWindowLink>{' '}
            for about 24 hours, to give moderators time to approve the post.
          </li>
          <li>
            the post was removed before December 2019, when Reddit{' '}
            <NewWindowLink reddit="/r/changelog/comments/e66fql/post_removal_details_on_the_new_design_redesign/">
              announced these notices
            </NewWindowLink>
            . Here is an old removed post{' '}
            <NewWindowLink reddit={old_removed_post}>on Reddit</NewWindowLink>{' '}
            and <a href={old_removed_post}>on Reveddit</a>.
          </li>
        </ul>
      </>
    ),
  },
  'removal-reason': {
    question: 'How can I find out why something was removed?',
    content: (
      <>
        <p>
          You can inquire about a specific post or comment using the{' '}
          <code>Message the mods</code> button. This prepares a pre-filled
          message to the subreddit's moderators. A post's removal reason may
          appear in its flair or in a moderator's comment on the post.
        </p>
        <p>
          In addition, some subreddits publish their moderators' log through a
          bot called {publicmodlogs}. For those, clicking the label on Reveddit,
          such as <code>Removed by a moderator</code>, may show more details
          such as the moderator's name and a reason.
        </p>
        <p>
          You can ask moderators to make their log public with this{' '}
          {ask_for_log_message}. To do so for a subreddit you moderate, add{' '}
          {publicmodlogs} as a moderator with no permissions.
        </p>
      </>
    ),
  },
  unarchived: {
    question: 'Why is removed content sometimes not visible?',
    content: (
      <>
        <p>
          Reddit gives out neither the words nor the author of a removed
          comment. This site used to fill them in from an archive called
          Pushshift, and can't any more.
        </p>
        <p>
          <AnswerLink id="restore">"{LOOK_FOR_COPY}"</AnswerLink> asks the
          Internet Archive, which has copies of some threads.
        </p>
        <p>
          <ExtensionLink /> can keep a private copy of the posts and comments
          you read. When one of them is removed later, you can still read it
          here and on Reddit. Turn that on in the extension's options, under
          "Copies of what you read".
        </p>
        <p>
          Your own removed comments are marked on your user page when the
          extension is installed.
        </p>
        {see_also_removed_replies}
      </>
    ),
  },
  restore: {
    question: `What does "${LOOK_FOR_COPY}" do?`,
    content: (
      <>
        <p>
          It is under removed comments in a thread, and asks the Internet
          Archive for their words. The comment then shows them, with a link to
          the copy they come from, or says that there is no copy.
        </p>
        <p>
          The button used to be called "Restore" and also looked on the pages of
          people who wrote nearby. Reddit no longer lists removed comments
          there.
        </p>
      </>
    ),
  },
  'unknown-removed': {
    question: 'What does "Removed by a moderator or a bot" mean?',
    content: (
      <>
        <p>
          Reddit doesn't say who it was: a moderator, the subreddit's automatic
          rules (AutoModerator), another bot, or Reddit's spam filter. When a
          subreddit{' '}
          <AnswerLink id="removal-reason">
            publishes its moderators' log
          </AnswerLink>
          , the label names who did it. When Reddit's own staff removed
          something, the label says so.
        </p>
        <p>
          Note, when an account is suspended by Reddit, all the posts and
          comments for that account may be removed. The Reddit API does not
          indicate where suspension-related removals occur and so Reveddit
          cannot see or mark where this happens. You can check if an account has
          been suspended on its Reddit or Reveddit user page. Temporary
          suspensions may also remove content created before the suspension.
        </p>
      </>
    ),
  },
  [removed_replies_key]: removed_replies,
  errors: {
    question: 'An error appeared. What happened?',
    content: (
      <>
        <p>
          Reddit refuses the site's own requests, so <ExtensionLink /> makes
          them from your browser, signed in to Reddit as you. When a page
          doesn't load, its headline says why:
        </p>
        <ul>
          <li>
            <b>This page needs the free extension.</b> Install <ExtensionLink />{' '}
            in Chrome, Edge or Firefox on a computer, then reload the page. Most
            browsers on phones can't run it.
          </li>
          <li>
            <b>Reveddit Real-Time is turned off.</b> It ran here before but is
            now turned off or removed. Turn it on in your browser's extensions
            page and reload, or install it again.
          </li>
          <li>
            <b>Your Reveddit Real-Time is out of date.</b> Versions older than
            0.0.5.21 still track your removed content but can't connect this
            website. See <Link to="/update-help/">update help</Link>.
          </li>
          <li>
            <b>This window isn't signed in to Reddit.</b> Sign in at
            www.reddit.com in this window, then try again.
          </li>
          <li>
            <b>Reddit refused this request.</b> Wait a few minutes, then try
            again.
          </li>
          <li>
            <b>Reddit asked this browser to slow down.</b> Wait a few minutes,
            then try again.
          </li>
          <li>
            <b>The extension didn't answer.</b> Reload the page. If that doesn't
            help, restart your browser.
          </li>
        </ul>
        <p>
          If you already have a Reddit API key, adding it in{' '}
          <HelpButton hash="settings">Reveddit settings</HelpButton> also
          reconnects the site. When requests using it fail, check the key on{' '}
          <NewWindowLink reddit="/prefs/apps">
            Reddit.com/prefs/apps
          </NewWindowLink>
          . Reddit no longer issues new keys.
        </p>
        <p>
          "Technical details" under the error lists each way the page tried to
          reach Reddit and what happened. Include it when you report a problem
          on{' '}
          <NewWindowLink href="https://github.com/reveddit/reveddit/issues">
            GitHub
          </NewWindowLink>
          .
        </p>
      </>
    ),
  },
  limits: {
    question: 'Any limitations?',
    content: (
      <>
        <h4>I. Untracked content</h4>
        <p>
          The following content is unavailable on Reddit user pages and
          therefore cannot be tracked with Reveddit user pages,
        </p>
        <ul>
          <li>
            Content from banned subreddits. The{' '}
            <Link to="/r/?contentType=history">subreddit history page</Link> may
            display some content.
          </li>
          <li>Reddit live/chat comments</li>
          <li>
            Other people's removed comments. Reddit no longer shows them on
            profiles.
          </li>
        </ul>
        <h4>II. The words of removed comments</h4>
        <p>
          A thread shows where comments were removed, but Reddit doesn't give
          out what they said. See{' '}
          <AnswerLink id="unarchived">
            Why is removed content sometimes not visible?
          </AnswerLink>
        </p>
        <h4>III. Lost in 2026</h4>
        <p>
          Reddit closed the access Reveddit's servers used, so these no longer
          work:
        </p>
        <ul>
          <li>
            Moderator tags. Comments by moderators who didn't mark them as
            moderator comments no longer get the "Mod" mark, and the moderator
            filter misses them.
          </li>
          <li>
            Telling deleted accounts from shadowbanned ones. A user page now
            says the account may be either. Suspended accounts still show as
            suspended.
          </li>
          <li>
            Quarantined subreddits. Reveddit reached them through its own Reddit
            accounts, which no longer work, so their pages may not load.
          </li>
        </ul>
      </>
    ),
  },
  heard: {
    question: "Why haven't I heard about this?",
    content: (
      <>
        <p>
          Subreddits such as LifeProTips, todayilearned, and YouShouldKnow
          rarely approve submissions about Reveddit because of rules against
          posts related to software, social media, or self-promotion. Other
          times, a submitter's intuition about what is on-topic may not align
          with moderators' rules. And, most subreddits{' '}
          <NewWindowLink reddit="/r/assholedesign/wiki/common_topics">
            forbid posts about Reddit
          </NewWindowLink>
          , including AssholeDesign, MildlyInfuriating, and CrappyDesign. A
          submission about Reveddit may be removed when:
        </p>
        <ul>
          <li>
            <NewWindowLink href="/info/?id=t3_v9hr8j,t3_peya4z,t3_jzyx2t,t3_eulr25,t3_eovmxf,t3_dbad5a,t3_cullyo,t3_cs9hsb,t3_crrf7u,t3_fr65qj,t3_gdxli5,t3_gnt7vc,t3_geravh,t3_h0lp80,t3_hl4mj7,t3_f7sbyx,t3_evedjn,t3_bdauo6,t3_ak4m28,t3_a7nnxs,t3_9ikef8,t3_5l8ls1,t3_5jum2v">
              Moderators remove it
            </NewWindowLink>
          </li>
          <li>
            Reddit's spam filter{' '}
            <NewWindowLink href="/info/?id=t3_oqwg44,t3_rr0z7x,t3_see2yw,t3_or2hru,t3_o5d5yg,t3_lh6ghm">
              marks it as spam
            </NewWindowLink>
          </li>
        </ul>
        <p>
          Places where Reveddit has been successfully shared are{' '}
          <AnswerLink id="react">listed here</AnswerLink>.
        </p>
      </>
    ),
  },
  share: {
    question: 'How can I share it?',
    content: (
      <>
        <p>
          Tell people that <em>reviewable moderation</em> is important. You can{' '}
          <TwitterLink>post on X</TwitterLink> about it,{' '}
          <NewWindowLink old={true} reddit={pinPostLink}>
            pin it
          </NewWindowLink>{' '}
          to your Reddit profile, and post or comment in a subreddit as{' '}
          <AnswerLink id="react">many others have done</AnswerLink>.
        </p>
      </>
    ),
  },
  altered: {
    question: 'How else does Reddit appear differently for me?',
    content: (
      <>
        <p>
          Since January 2022, "blocking" allows users to prevent other users
          from seeing or replying to their content. See the following posts for
          more information:
        </p>
        <ul className="mentions">
          <Mention
            created_utc={1642523415}
            timePrefix="r/blog "
            title="Announcing Blocking Updates"
            reddit="/r/blog/comments/s71g03/announcing_blocking_updates"
          />
          <Mention
            created_utc={1643221832}
            timePrefix="r/TheoryOfReddit "
            title="Reddit's new block feature and its effects on spreading misinformation and propaganda."
            href="/v/TheoryOfReddit/comments/sdcsx3/testing_reddits_new_block_feature_and_its_effects?ps_after=1643319803%2C1643807744"
          />
          <Mention
            created_utc={1643209440}
            timePrefix="r/ModSupport "
            title="We need to talk about people weaponizing the block feature."
            href="/v/ModSupport/comments/sd7zsa/we_need_to_talk_about_people_weaponizing_the"
          />
          <Mention
            created_utc={1645373607}
            timePrefix="r/ModSupport "
            title="This new block feature is nothing but trouble and not just for mods. Users are complaining about being locked out of conversation by bad faith accounts blocking them."
            reddit="/r/ModSupport/comments/swzqy4/war_against_the_block_and_report_features/hxptoih"
          />
          <Mention
            created_utc={1643777017}
            timePrefix="r/bestof "
            title="...a major flaw"
            reddit="/r/bestof/comments/sifqkr/uconversationcold8641_tests_out_reddits_new"
          />
          <Mention
            created_utc={1643073643}
            timePrefix="r/Austin "
            title="...it's easily abusable by trolls and misinformation spreaders"
            reddit="/r/Austin/comments/sc18ob/dear_mods_please_complain_about_the_new_blocking"
          />
          <Mention
            created_utc={1643583564}
            timePrefix="r/help "
            title="...it gives trolls and users spreading harmful misinformation an enormous amount of power."
            reddit="/r/help/comments/sglh3q/block_feature_constantly_being_abused_how_do_we"
          />
          <Mention
            created_utc={1642972951}
            timePrefix="r/Scotland "
            title="This sub is about to devolve into two echo Chambers"
            reddit="/r/Scotland/comments/sb49rj/this_sub_is_about_to_devolve_into_two_echo?sort=top"
          />
          <Mention
            created_utc={1643319787}
            timePrefix="r/mormon "
            title="...I think it will destroy Reddit communities"
            reddit="/r/mormon/comments/se9ixe/new_blocking_function_for_reddit"
          />
        </ul>
      </>
    ),
  },
}

// Each one's name is its address too: /about/faq/#removals
export const GROUPS = [
  {
    name: 'about',
    title: 'About Reveddit',
    ids: ['description', 'need', 'true', 'username', 'react', 'heard'],
  },
  {
    name: 'removals',
    title: 'Removals',
    ids: [
      'extension',
      'removal-reason',
      removed_replies_key,
      'shadowban',
      id_doesntSayPostRemoved,
      'unknown-removed',
      'user-deleted',
    ],
  },
  {
    name: 'problems',
    title: 'When something looks wrong',
    ids: ['errors', 'unarchived', 'restore', 'limits', 'javascript'],
  },
  {
    name: 'more',
    title: 'More',
    ids: ['linker-extension', 'share', 'altered'],
  },
]
