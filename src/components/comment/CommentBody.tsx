import React from 'react'
import { markdownToHTML, textSaysRemoved } from 'utils'
import { usePageType } from 'contexts/page'
import { useHasLocalCopy, COPY_PAGES } from 'api/reddit/localCopies'
import LocalCopy from 'components/comment/LocalCopy'

// Reddit's own staff leave a word in place of what they remove. It is shown.
export const hasWords = comment =>
  !comment.deleted &&
  Boolean(
    comment.removal_reason || !comment.removed || !textSaysRemoved(comment.body)
  )

// A comment's words, or what stands in their place
const CommentBody = ({
  noWords = null,
  ...comment
}: {
  noWords?: React.ReactNode
  [key: string]: any
}) => {
  const page_type = usePageType()
  // some older archived comments have no name
  const name = comment.name || `t1_${comment.id}`
  // Only a removal by moderators or Reddit, never its author's deletion, only
  // on the pages the extension answers, and not where one's own words show
  const hasLocalCopy = useHasLocalCopy(
    name,
    Boolean(
      comment.removed &&
      !comment.deleted &&
      !comment.reveddit_own_body &&
      COPY_PAGES.has(page_type)
    )
  )
  return (
    <div className="comment-body words-of-item">
      {comment.reveddit_note && <p>Note: {comment.reveddit_note}</p>}
      {hasWords(comment) ? (
        <div
          dir="auto"
          dangerouslySetInnerHTML={{ __html: markdownToHTML(comment.body) }}
        />
      ) : (
        !comment.deleted && noWords
      )}
      {hasLocalCopy && <LocalCopy id={name} />}
    </div>
  )
}

export default CommentBody
