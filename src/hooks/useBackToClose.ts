import { useEffect, useRef } from 'react'
import { takeWrittenAddress } from 'state'

// What is open over the page, the uppermost last: how each one closes
const openBoxes: Array<() => void> = []
// Steps back taken here, to take out the entry of a box that closed
let ownSteps = 0

window.addEventListener('popstate', () => {
  if (ownSteps) {
    ownSteps -= 1
  } else if (openBoxes.length) {
    openBoxes.pop()()
  } else {
    return
  }
  // This entry is from before the box opened, so it lacks what the filters
  // wrote in the address since
  const written = takeWrittenAddress()
  if (written) {
    const address = written.replace(/#.*/, '') + window.location.hash
    window.history.replaceState(window.history.state, '', address)
  }
})

export const setAddressHash = (hash: string) => {
  const { pathname, search } = window.location
  const address = pathname + search + (hash && '#' + hash)
  window.history.replaceState(window.history.state, '', address)
}

// Back closes what covers the page (a dialog, the phone's filters), as people
// on a phone expect it to. Opening adds an entry to the history for that, and
// closing in any other way takes the entry out again.
//
// hash:       what the address ends in while it is open
// inAddress:  the page was opened at that hash, so there is no entry to add
// Returns a function to call when a link in the box leads elsewhere: the entry
// is that page's then, and stays.
export const useBackToClose = (
  isOpen: boolean,
  close: () => void,
  { hash = '', inAddress = false } = {}
) => {
  const latestClose = useRef(close)
  latestClose.current = close
  const keepsEntry = useRef(false)

  useEffect(() => {
    if (!isOpen) return undefined
    const { pathname } = window.location
    const closeThis = () => latestClose.current()
    keepsEntry.current = false
    takeWrittenAddress()
    if (!inAddress) {
      window.history.pushState(window.history.state, '')
      openBoxes.push(closeThis)
    }
    return () => {
      if (inAddress) {
        if (window.location.pathname === pathname && !keepsEntry.current) {
          setAddressHash('')
        }
        return
      }
      const at = openBoxes.indexOf(closeThis)
      if (at < 0) return
      openBoxes.splice(at, 1)
      if (window.location.pathname === pathname && !keepsEntry.current) {
        ownSteps += 1
        window.history.back()
      }
    }
  }, [isOpen])

  // One dialog can take the place of another, with a hash of its own
  useEffect(() => {
    if (isOpen) {
      setAddressHash(hash)
    }
  }, [isOpen, hash])

  return () => {
    keepsEntry.current = true
  }
}
