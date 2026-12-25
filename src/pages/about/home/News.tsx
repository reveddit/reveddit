import React, { useRef, useState } from 'react'
import { media } from 'components/modals/Misc'
import { NewWindowLink, RedditOrLocalLink } from 'components/ui/Links'
import { getTimeSpan } from 'utils'

interface NewsItem {
  title: string
  created_utc: number
  href?: string
  // on Reddit
  reddit?: string
  short?: boolean
  // on this site
  to?: string
}

// The newest first
const NEWS: NewsItem[] = [
  {
    href: 'https://ghostedwatch.com',
    title: 'GhostedWatch — reveddit for patriots.win & scored.co',
    created_utc: 1783049145,
  },
  {
    href: media.ofh.news_url,
    title: media.ofh.news_text,
    created_utc: 1704206700,
  },
  {
    href: media.cw.news_url,
    title: media.cw.news_text,
    created_utc: 1689944502,
  },
  {
    reddit: '/14ofm29',
    short: true,
    title: "I'm the creator of Reveddit. AMA",
    created_utc: 1688274418,
  },
  {
    href: 'https://www.youtube.com/watch?v=ndiAl6QEA6k&t=1345s',
    title:
      'The Problem with Shadowbanning on Reddit and Beyond: A discussion with Reveddit Owner Robert Hawkins',
    created_utc: 1687176001,
  },
  {
    href: 'https://removed.substack.com/p/twitters-throttling-of-what-is-a',
    title:
      "Article: Twitter's Throttling Of “What is a Woman?” Was Not Censorship",
    created_utc: 1687176000,
  },
  {
    href: 'https://removed.substack.com/p/the-beginnings-of-shadowbans-and',
    title: '[REMOVED] on substack',
    created_utc: 1681790400,
  },
  {
    href: 'https://shadowmoderation.com/2022-10-transparent-moderation/',
    title: 'Talk: Improving online discourse with transparent moderation',
    created_utc: 1665580500,
  },
  {
    reddit: '/wxfjvy',
    short: true,
    title: 'Podcast: What is shadow moderation?',
    created_utc: 1661437289,
  },
  {
    reddit: '/w8i11a',
    short: true,
    title: 'Admin transparency',
    created_utc: 1658837092,
  },
  {
    reddit: '/pkugyl/',
    short: true,
    title: 'History through 2021/06',
    created_utc: 1631180038,
  },
  {
    reddit: '/n3q106/',
    short: true,
    title: '+ u/modlogs data, date picker',
    created_utc: 1620025350,
  },
  {
    reddit: '/ki88o3/',
    short: true,
    title: 'Author buttons and filters',
    created_utc: 1608653464,
  },
  {
    reddit: '/kfdaj7/',
    short: true,
    title: 'Top removed content per subreddit',
    created_utc: 1608262786,
  },
  {
    reddit: '/r/RethinkReddit',
    title: 'r/RethinkReddit',
    created_utc: 1602822760,
  },
  {
    reddit: '/hq7a8s/',
    short: true,
    title: 'Showing archive delay',
    created_utc: 1594608021,
  },
  {
    to: '/r/all/missing-comments/',
    title: 'tracking missing comments',
    created_utc: 1591339363,
  },
  {
    reddit: '/gdaj40/',
    short: true,
    title: 'added public mod logs + other updates',
    created_utc: 1588594602,
  },
  {
    reddit: '/estw67/',
    short: true,
    title: 'random user, collapsed comments, xposts',
    created_utc: 1579789966,
  },
  {
    to: '/add-ons/',
    title: 'real-time notifier extension',
    created_utc: 1576163308,
  },
  {
    reddit: '/e1wsqy/',
    short: true,
    title: 'revddit.com -> www.reveddit.com',
    created_utc: 1574768321,
  },
  {
    reddit: '/db5hfm/',
    short: true,
    title: 'tip: /y and /v aliases for /user and /r',
    created_utc: 1569812523,
  },
  {
    reddit:
      '/r/shortcuts/comments/ct64s6/is_it_possible_to_modify_a_copied_link/exkas2j/?context=3',
    title: 'Reveddit shortcut for iOS',
    created_utc: 1566381957,
  },
  {
    reddit: '/clwnxg/',
    short: true,
    title: 'Reveddit linker extension',
    created_utc: 1564927561,
  },
  {
    reddit: '/9n9l45/',
    short: true,
    title: 'site launch',
    created_utc: 1539261445,
  },
]

const NUM_NEWEST = 3

const getAge = (created_utc: number) =>
  getTimeSpan(Date.now() / 1000 - created_utc)

const Age = ({ created_utc }) => {
  const date = new Date(created_utc * 1000)
  return (
    <time dateTime={date.toISOString()} title={date.toString()}>
      {getAge(created_utc)} ago
    </time>
  )
}

export const News = () => {
  const [showAll, setShowAll] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const toggle = () => {
    if (showAll) {
      // the button is far down the list
      heading.current.scrollIntoView({ block: 'nearest' })
    }
    setShowAll(!showAll)
  }
  return (
    <section>
      <h2 ref={heading}>News</h2>
      <ul className="news">
        {(showAll ? NEWS : NEWS.slice(0, NUM_NEWEST)).map(
          ({ title, created_utc, href, ...address }) => (
            <li key={created_utc}>
              {href ? (
                <NewWindowLink href={href}>{title}</NewWindowLink>
              ) : (
                <RedditOrLocalLink {...address}>{title}</RedditOrLocalLink>
              )}
              <Age created_utc={created_utc} />
            </li>
          )
        )}
      </ul>
      <p className="more">
        <button type="button" className="link-button" onClick={toggle}>
          {showAll ? 'Show fewer' : 'All news'}
        </button>
      </p>
    </section>
  )
}

export default News
