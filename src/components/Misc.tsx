import React from 'react'
import { www_reddit } from 'api/reddit'
import { NewWindowLink } from 'components/ui/Links'
import { SimpleURLSearchParams } from 'utils'

// On Reddit: a message to a subreddit's moderators, about an item of theirs
export const getMessageModsPath = ({
  permalink = '',
  subreddit = '',
  message_body = '',
  message_subject = '',
}) =>
  '/message/compose' +
  new SimpleURLSearchParams()
    .setParams({
      to: '/r/' + subreddit,
      message: message_body || '\n\n\n' + www_reddit + permalink,
      ...(message_subject && { subject: message_subject }),
    })
    .toString()

export const MessageMods = ({ children = 'Message the mods', ...message }) => (
  <NewWindowLink reddit={getMessageModsPath(message)}>{children}</NewWindowLink>
)
