import React from 'react'
import { DialogContent } from 'contexts/modal'
import { ALL_ACTIONS_META } from 'components/common/RemovedBy'
import { ActionHelp, AllActionsHelp } from 'components/modals/ActionHelp'
import { HistoryOfBlockedSubreddit, media } from 'components/modals/Misc'
import Settings from 'components/modals/Settings'
import Welcome from 'components/modals/Welcome'
import { NewsCarousel } from 'components/NewsCarousel'
import { SocialLinks } from 'components/Misc'
import { WhyText, WHY_TITLE } from 'components/WhyExtension'

const why = { title: WHY_TITLE, content: <WhyText /> }

const DIALOGS: Record<string, DialogContent> = {
  settings: { title: 'Settings', content: <Settings /> },
  action_help: { title: 'What happened to it', content: <AllActionsHelp /> },
  // these two are only in links from before
  welcome: { title: 'Welcome to Reveddit', content: <Welcome /> },
  reddit_breaking_change: why,
  banned: {
    title: 'Historical view',
    content: <HistoryOfBlockedSubreddit />,
  },
  subreddit_unavailable: {
    title: 'Historical view',
    content: <HistoryOfBlockedSubreddit />,
  },
  news_ribbon: { title: 'News', content: <NewsCarousel />, isWide: true },
}

const addMedia = (hash, { title, content: Content }) => {
  DIALOGS[hash] = {
    title,
    content: (
      <>
        <Content />
        <SocialLinks />
      </>
    ),
    isWide: true,
  }
}
Object.values(media).forEach(item => addMedia(item.url_hash, item))
addMedia('spread_word', media.fe)

// The dialogs with an address of their own: page/#settings opens one
export const getDialogForHash = (hash: string): DialogContent | undefined => {
  const [, action = ''] = hash.match(/^action_(.+)_help$/) || []
  const meta = ALL_ACTIONS_META[action]
  if (meta) {
    return { title: meta.filter_text, content: <ActionHelp meta={meta} /> }
  }
  return Object.hasOwn(DIALOGS, hash) ? DIALOGS[hash] : undefined
}
