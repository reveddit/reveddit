import React from 'react'
import {
  markdownToHTML,
  commentIsRemoved,
  commentIsOrphaned,
  commentIsMissingInThread,
  get,
  put,
  getRemovedMessage,
  getRemovedWithinText,
  commentRemovedByReddit,
} from 'utils'
import { useGlobalStore } from 'state'
import { Notice } from 'components/common/Notice'
import RestoreComment, {
  HideUnarchivedComments,
} from 'data_processing/RestoreComment'
import { NewWindowLink } from 'components/ui/Links'
import { UserNameEntry } from 'components/Misc'
import { LabelWithModal, RESTORED } from 'components/common/RemovedBy'
import { usePageType } from 'contexts/page'
import LocalCopy from 'components/comment/LocalCopy'
import { useHasLocalCopy, COPY_PAGES } from 'api/reddit/localCopies'

const notices = {
  orphaned: 'hideOrphanedNotice',
  missing: 'hideMissingInThreadNotice',
  context: 'hideContextInThreadNotice',
}

const dismiss = noticeType => {
  put(notices[noticeType], true)
  for (const el of document.querySelectorAll(
    `.comment .notice-with-link.${noticeType}`
  )) {
    ;(el as HTMLElement).style.display = 'none'
  }
}
const hasVisitedUserPage = get('hasVisitedUserPage', null)
let usernameEntry = <></>
if (!hasVisitedUserPage) {
  usernameEntry = <UserNameEntry />
}

const CommentBody = props => {
  const global = useGlobalStore()
  const page_type = usePageType()
  // some older pushshift data does not have name
  const fullname = props.name || `t1_${props.id}`
  // Only a removal by moderators or Reddit, never its author's deletion, and
  // only on the pages the extension answers
  const hasLocalCopy = useHasLocalCopy(
    fullname,
    Boolean(props.removed && !props.deleted && COPY_PAGES.has(page_type))
  )
  let innerHTML = '',
    actionDescription = '',
    searchAuthorsForm = '',
    restoredTag = '',
    hideUnarchivedButton = '',
    removedMessage = <></>
  const isThread = page_type === 'thread'
  const comment_Is_Removed =
    commentIsRemoved(props) || commentRemovedByReddit(props)
  if (!props.deleted) {
    const archiveRemoved_or_noArchive_or_fromAddUser =
      (props.archive_body_removed ||
        !props.archive_processed ||
        props.from_add_user) &&
      !props.removal_reason
    if (
      (comment_Is_Removed ||
        (isThread && archiveRemoved_or_noArchive_or_fromAddUser)) &&
      props.removed
    ) {
      if (isThread) {
        if (comment_Is_Removed) {
          searchAuthorsForm = <RestoreComment {...props} />
        } else if (archiveRemoved_or_noArchive_or_fromAddUser) {
          // explicit for clarity, could be else { w/no condition
          const within = props.archive_body_removed
            ? getRemovedWithinText(props)
            : ''
          restoredTag = (
            <LabelWithModal
              hash="action_restored_help"
              removedby={RESTORED}
              details={within ? 'removed' + within : ''}
            />
          )
          innerHTML = markdownToHTML(props.body)
        }
      }
      if (!innerHTML) {
        if (props.removal_reason) {
          innerHTML = markdownToHTML(props.body)
        } else {
          removedMessage = (
            <>
              <p>{getRemovedMessage(props, 'comment', global.state)}</p>
              {usernameEntry}
            </>
          )
        }
      }
      if (comment_Is_Removed && !searchAuthorsForm) {
        hideUnarchivedButton = <HideUnarchivedComments />
      }
    } else {
      if (page_type === 'user') {
        if (!props.removed) {
          if (commentIsMissingInThread(props)) {
            if (!get(notices.missing, false)) {
              actionDescription = (
                <Notice
                  className="missing"
                  title="missing"
                  message={
                    <div>
                      Due to a{' '}
                      <NewWindowLink reddit={'/gwzbv0'}>
                        rare bug in reddit
                      </NewWindowLink>
                      , this comment is missing in its thread. Click the
                      reddit-parent link below to confirm this comment does not
                      appear.
                    </div>
                  }
                  dismissFn={() => dismiss('missing')}
                />
              )
            }
          } else if (
            commentIsOrphaned(props) &&
            !get(notices.orphaned, false)
          ) {
            actionDescription = (
              <Notice
                className="orphaned"
                title="orphaned"
                message="This comment is not removed. It is less visible because the parent comment or link itself was removed."
                dismissFn={() => dismiss('orphaned')}
              />
            )
          }
        } else if (!props.removal_reason && !get(notices.context, false)) {
          actionDescription = (
            <Notice
              className="context"
              title="show comments in context"
              message="The 'context' and 'full comments' links below can show this comment in its thread's context."
              dismissFn={() => dismiss('context')}
            />
          )
        }
      } else if (props.reveddit_note) {
        actionDescription = (
          <Notice
            className="reveddit_notice"
            title="Note"
            message={props.reveddit_note}
          />
        )
      }
      innerHTML = markdownToHTML(props.body)
    }
  } else {
    removedMessage = usernameEntry
  }

  return (
    <div className="comment-body">
      {actionDescription}
      {restoredTag}
      <div dangerouslySetInnerHTML={{ __html: innerHTML }} />
      {removedMessage}
      {hasLocalCopy && <LocalCopy id={fullname} />}
      {searchAuthorsForm}
      {hideUnarchivedButton}
    </div>
  )
}

export default CommentBody
