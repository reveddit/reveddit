import { useEffect, useRef } from 'react'
import { keepWrittenAddress } from 'state'

// What is open over the page, the uppermost last: how each one closes
const openBoxes: Array<() => void> = []
// Steps back taken here, to take out the entry of a box that closed
let ownSteps = 0
// What to do once such a step is done
let next: (() => void) | null = null

const goOn = () => {
  const then = next
  next = null
  then?.()
}

window.addEventListener('popstate', () => {
  if (ownSteps) {
    ownSteps -= 1
  } else if (openBoxes.length) {
    openBoxes.pop()()
  }
  keepWrittenAddress()
  if (!ownSteps) {
    goOn()
  }
})

// For what leads from an open box to another page. It takes the box's entry
// out first, so that Back leads from there to this page as it is now.
// Returns false, and does nothing, where no box has added an entry.
const MAX_WAIT_MS = 500

export const leaveBoxes = (then: () => void) => {
  if (!openBoxes.length) {
    return false
  }
  next = then
  ownSteps += 1
  window.history.go(-openBoxes.splice(0).length)
  // the step back is all but instant, but nothing promises that it is reported
  window.setTimeout(() => next === then && goOn(), MAX_WAIT_MS)
  return true
}

// Opens another page, from a box or from the page itself
export const openPage = (address: string) => {
  const open = () => {
    window.location.href = address
  }
  if (!leaveBoxes(open)) {
    open()
  }
}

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
