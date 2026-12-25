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

// What the headline says over all of them, removed one by one or not
export const getFoundHidden = (total: number) => {
  if (total < 3) {
    return total === 1
      ? "Others don't see this"
      : `Others see neither of these ${total}`
  }
  return `Others see none of these ${count(total)}`
}

export const HiddenAccount = ({ who, since }) => {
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
      icon="hidden"
      isRed
      title="Only you can see this account"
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
      more={<a href="/about/faq/#shadowban">What is a shadowban?</a>}
    >
      <p>
        Reddit hides your profile, posts and comments from everyone else. That
        is most likely a shadowban, and Reddit doesn't tell people about those.
      </p>
      <p className="aside">
        Noticed on {toDay(since)}. Removal alerts are paused until it ends.
      </p>
    </EmptyBox>
  )
}
