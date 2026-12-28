import React from 'react'
import { removedFilter_types, useGlobalStore } from 'state'
import { usePageType } from 'contexts/page'
import { EmptyBox } from 'components/LoadState'
import { count } from 'components/found'
import { NewWindowLink } from 'components/ui/Links'

// The visitor's own page, while Reddit shows the account to nobody else. The
// extension notices, since only it reads the page both ways.

const toDay = (ms: number) => {
  const date = new Date(ms)
  const isThisYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    ...(!isThisYear && { year: 'numeric' }),
  })
}

// What the headline says over all of them, removed one by one or not. Of an
// account that is or may be suspended only the profile is known to be gone.
export const getFoundHidden = (total: number, maybeSuspended = false) => {
  if (maybeSuspended) return "Others can't see this list"
  if (total < 3) {
    return total === 1
      ? "Others don't see this"
      : `Others see neither of these ${total}`
  }
  return `Others see none of these ${count(total)}`
}

// isUnsure: Reddit didn't say whether it suspended the account
export const HiddenAccount = ({
  who,
  since,
  isSuspended = false,
  isUnsure = false,
}) => {
  const { state, setState, removedFilter_update } = useGlobalStore()
  const page_type = usePageType()
  const { items, userNext, show, loadProblem } = state
  // the list, all of it: the page would start with the removed ones
  const showItems = async () => {
    await removedFilter_update(removedFilter_types.all, page_type)
    await setState({ showsHiddenAccount: true })
  }
  const isWhole = items.length > 0 && !userNext && !show
  return (
    <EmptyBox
      who={who}
      facts={['Your account']}
      icon={isSuspended ? 'shield' : 'hidden'}
      isRed
      title={
        isSuspended
          ? 'Reddit suspended your account'
          : 'Only you can see this account'
      }
      actions={
        <>
          <NewWindowLink reddit="/appeals" className="btn main">
            Appeal to Reddit
          </NewWindowLink>
          {(items.length > 0 || loadProblem) && (
            <button type="button" className="btn" onClick={showItems}>
              {!isWhole
                ? 'Show my items'
                : items.length === 1
                  ? 'Show my one item'
                  : `Show my ${count(items.length)} items`}
            </button>
          )}
        </>
      }
      more={
        isSuspended ? undefined : (
          <a href="/about/faq/#shadowban">What is a shadowban?</a>
        )
      }
    >
      {/* the same words as the extension's popup (popup-notices.tsx) */}
      {isSuspended ? (
        <p>
          Others can't see your profile while it's suspended, and your posts and
          comments may be hidden too. Reddit sends a message that says why.
        </p>
      ) : isUnsure ? (
        <p>
          Others can't see your profile. Unless Reddit told you that it
          suspended your account, that's most likely a shadowban. Reddit doesn't
          tell people about those.
        </p>
      ) : (
        <p>
          Reddit hides your profile, posts and comments from everyone else. That
          is most likely a shadowban, and Reddit doesn't tell people about
          those.
        </p>
      )}
      <p className="aside">
        Noticed on {toDay(since)}. Removal alerts are paused until it ends.
      </p>
    </EmptyBox>
  )
}
