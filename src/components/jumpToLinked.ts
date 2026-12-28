import { jumpToHash } from 'utils'

// To what the address names, once that is on the page. From then on people read,
// so nothing takes them there again. But while the page still moves there, as it
// does in a tab nobody has looked at yet, more items can move the place too. And
// a page may be too short to move until they come.
export const makeJumpToLinked = global => {
  const { hash } = window.location
  let jump = null
  let isOnTheWay = false
  let hasMoved = false
  return ({ isFirstView = false } = {}) => {
    const hasGoneOn = window.location.hash !== hash
    const hasScrolled = window.scrollY > 0 && !(isFirstView && hash)
    if (hasGoneOn || (!isOnTheWay && (hasMoved || hasScrolled))) {
      return
    }
    jump?.stop()
    const { initialFocusCommentID } = global.getState()
    jump = jumpToHash(
      hash || (initialFocusCommentID && '#t1_' + initialFocusCommentID)
    )
    isOnTheWay = Boolean(jump)
    jump?.on('end', () => {
      isOnTheWay = false
      hasMoved = window.scrollY > 0
    })
  }
}
