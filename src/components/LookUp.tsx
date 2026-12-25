import React, { useEffect, useRef, useState } from 'react'
import { Icon } from 'components/ui/Icon'
import { lookUpAddress } from 'components/lookUpAddress'
import { useExtensionStatus } from 'api/reddit/extensionStatus'
import { useIsMobile } from 'hooks/mobile'
import { openPage } from 'hooks/useBackToClose'
import { getCustomClientID } from 'utils'

// User pages load only through the extension, or with an API key, so names are
// offered only where there is one of them. A typed u/name works either way.
export const useNamesWork = () => {
  const isRunning = useExtensionStatus() === 'running'
  return isRunning || Boolean(getCustomClientID())
}

const useHint = () => {
  const namesWork = useNamesWork()
  const isMobile = useIsMobile()
  if (!namesWork) {
    return 'r/subreddit or a link'
  }
  return isMobile ? 'u/name, r/name or a link' : 'u/name, r/subreddit or a link'
}

export const LookUp = ({
  autoFocus = false,
  hasIcon = false,
  prefix = '',
  subredditPage = '',
  startsWith = '',
  loadsAll = false,
}: {
  autoFocus?: boolean
  hasIcon?: boolean
  // stands before the field where another name is asked for
  prefix?: '' | 'u/' | 'r/'
  // which of a subreddit's pages a name leads to
  subredditPage?: string
  startsWith?: string
  // a user's whole list, not just its first page
  loadsAll?: boolean
}) => {
  const namesWork = useNamesWork()
  const hint = useHint()
  const [text, setText] = useState(startsWith)
  const [problem, setProblem] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) {
      input.current?.focus({ preventScroll: true })
    }
    // Back can show this page as it was left, with what was looked up
    const clear = e => e.persisted && setText('')
    window.addEventListener('pageshow', clear)
    return () => window.removeEventListener('pageshow', clear)
  }, [])

  const handleSubmit = e => {
    e.preventDefault()
    if (!text.trim()) {
      input.current?.focus()
      return
    }
    const isUser = prefix ? prefix === 'u/' : namesWork
    const isName = /^\s*[\w-]+\s*$/.test(text)
    const { address, problem } = lookUpAddress(
      isName && subredditPage ? `r/${text.trim()}/${subredditPage}/` : text,
      { bareNameIs: isUser ? 'user' : 'subreddit', loadsAll }
    )
    if (address) {
      // a page started any other way would keep the last one's items
      openPage(address)
    } else {
      setProblem(problem)
    }
  }

  return (
    <div>
      <form className="lookup" onSubmit={handleSubmit}>
        {hasIcon && <Icon name="search" small />}
        {prefix && <span className="prefix">{prefix}</span>}
        <input
          ref={input}
          type="text"
          value={text}
          onChange={e => {
            setText(e.target.value)
            setProblem('')
          }}
          placeholder={prefix ? 'name' : hint}
          aria-label={
            prefix
              ? 'Look up another name'
              : namesWork
                ? 'Look up a user, a subreddit or a link'
                : 'Look up a subreddit or a link'
          }
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <button type="submit" className="btn main">
          Look up
        </button>
      </form>
      {problem && (
        <p className="error-text" role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}

// Without this page's filters: they were chosen for someone else
export const lookUpRandomUser = (subreddit = 'all') =>
  openPage(`/r/${subreddit}/x/`)

export default LookUp
