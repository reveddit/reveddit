import React, { useState } from 'react'
import { getShownExtensionStatus } from 'api/reddit/extensionStatus'
import { LookUp } from 'components/LookUp'
import { NewWindowLink } from 'components/ui/Links'
import { convertPathSub_reverse, get, put, shuffle } from 'utils'

// For old links to page/#banned and page/#subreddit_unavailable
export const HistoryOfBlockedSubreddit = () => {
  const redditPath = convertPathSub_reverse(window.location.pathname)
    .split('/')
    .slice(1, 3)
    .join('/')
  return (
    <>
      <p>
        <NewWindowLink reddit={`/${redditPath}`}>{redditPath}</NewWindowLink>{' '}
        can't be shown. It is private, banned, quarantined, or doesn't exist.
        This page may show some of its most upvoted removed comments from
        before.
      </p>
      <h4>Look something else up</h4>
      <LookUp />
    </>
  )
}

const hasVisitedSite = 'hasVisitedSite'

// This value has to change for new users to see it
// BETTER: Instead using 'SpreadWord', describe the content shown.
//         That way in the future it will be more clear that I need to use a different value for new content
// NOTE: Var vals for first two uses should remain the same
//         'hasSeenSpreadWord' -> Faithfully Engaged podcast, 1st appearance
//         'hasSeenSpreadWord_v2' -> Demo of YouTube comment shadow removals
export const hasSeenSpreadWord = 'hasSeenSpreadWord_v2'

const startTimes = ['1372', '1538', '2073', '3438', '3887', '4319']
const widespread = (
  <p>Shadow banning is more widespread than you think. Spread the word!</p>
)

// NOTE: id can contain param string
const YoutubeVideo = ({ id }) => {
  return (
    <iframe
      className="video"
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      title="YouTube video player"
      frameBorder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
    ></iframe>
  )
}

const AudioOnly = ({ href }) => (
  <p className="audio-only">
    <NewWindowLink href={href}>Audio only</NewWindowLink>
  </p>
)

export const CoupSaveAmerica = ({ topMessage = widespread }) => {
  return (
    <>
      {topMessage}
      <YoutubeVideo id="2_Fw0NgFZXk" />
      <AudioOnly href="https://podcasts.apple.com/us/podcast/exploring-shadow-banning-with-robert-hawkins/id1624175133?i=1000653301210" />
    </>
  )
}

export const YoutubeShadowRemovals = ({ topMessage = widespread }) => {
  return (
    <>
      {topMessage}
      <YoutubeVideo id="8e6BIkKBZpg" />
    </>
  )
}

export const FaithfullyEngaged = ({ topMessage = widespread }) => {
  const [startTime] = useState(shuffle(startTimes)[0])
  return (
    <>
      {topMessage}
      <YoutubeVideo id={`ndiAl6QEA6k?start=${startTime}`} />
      <AudioOnly href="https://podcasts.apple.com/us/podcast/the-problem-with-shadowbanning-on-reddit-and/id1665487526?i=1000617548040" />
    </>
  )
}

export const OnlyFoolHumans = () => {
  return (
    <>
      <NewWindowLink
        href={media.ofh.news_url}
        onClick={() => put(media.ofh.local_storage_var, true)}
      >
        <img
          alt="Link to article titled: Shadow Bans Only Fool Humans, Not Bots"
          src="/images/substack-media-2024-01-02.jpg"
        />
      </NewWindowLink>
    </>
  )
}

export const CensorshipWorse = () => {
  return (
    <>
      <NewWindowLink
        href={media.cw.news_url}
        onClick={() => put(media.cw.local_storage_var, true)}
      >
        <img
          alt="Link to article titled: A new red army is here: Widespread secret suppression scales thought police to levels not seen since the days of Nazis and Communists, and it is time to speak up about it."
          src="/images/substack-media-2023-07-21.jpg"
        />
      </NewWindowLink>
    </>
  )
}

export const media = {
  ofh: {
    title: 'Shadow Bans Only Fool Humans, Not Bots',
    content: OnlyFoolHumans,
    local_storage_var: 'hasSeenOnlyFoolHumansv2',
    url_hash: 'only_fool_humans',
    news_url: 'https://www.removednews.com/p/shadow-bans-only-fool-humans',
    news_text: 'Shadow Bans Only Fool Humans, Not Bots',
  },
  fe: {
    title: 'Faithfully Engaged podcast',
    content: FaithfullyEngaged,
    local_storage_var: 'hasSeenSpreadWord',
    url_hash: 'faithfully_engaged',
    news_url: 'https://www.youtube.com/watch?v=ndiAl6QEA6k&t=1345s',
    news_text:
      'The Problem with Shadowbanning on Reddit and Beyond: A discussion with Reveddit Owner Robert Hawkins',
  },
  yt: {
    title: 'YouTube shadow removals',
    content: YoutubeShadowRemovals,
    local_storage_var: 'hasSeenSpreadWord_v2',
    url_hash: 'youtube_shadow',
  },
  cw: {
    title: "Hate Online Censorship? It's Way Worse Than You Think.",
    content: CensorshipWorse,
    local_storage_var: 'hasSeenCensorshipWorse',
    url_hash: 'censorship_worse',
    news_url:
      'https://www.removednews.com/p/hate-online-censorship-its-way-worse',
    news_text: "Hate Online Censorship? It's Way Worse Than You Think.",
  },
  csa: {
    title: 'Coup Save America',
    content: CoupSaveAmerica,
    local_storage_var: 'sawCSA',
    url_hash: 'csa',
    news_url: 'https://www.youtube.com/watch?v=2_Fw0NgFZXk',
    news_text: '',
  },
  // '': {
  //   'title': '',
  //   'content': <></>,
  //   'local_storage_var': '',
  //   'url_hash': '',
  //   'news_url': '',
  //   'news_text': '',
  // },
}

const modals = Object.keys(media)

export const newUserModal = props => {
  // Disabled - users can access this content via the news list on the home page
  return
  if (
    window.location.hash === '#say' ||
    navigator.userAgent.includes('HeadlessChrome') ||
    navigator.userAgent.includes('ReactSnap')
  ) {
    return
  }
  if (getShownExtensionStatus() === 'absent' && !get(hasVisitedSite, false)) {
    props.openGenericModal({ hash: 'welcome' })
    put(hasVisitedSite, true)
    return
  }
  for (const key of modals) {
    const media_item = media[key]
    if (!get(media_item.local_storage_var)) {
      props.openGenericModal({ hash: media_item.url_hash })
      put(media_item.local_storage_var, true)
      return
    }
  }
}
