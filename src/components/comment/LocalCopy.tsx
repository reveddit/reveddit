import React, { useMemo, useState } from 'react'
import { prettyScore } from 'utils'
import Time from 'components/common/Time'
import { localCopy, LocalCopy as Copy } from 'api/reddit/localCopies'
import { localCopyWords } from 'components/comment/localCopyHTML'

// The words are drawn through the allowlist, never set as HTML
const KeptWords = ({ html }: { html: string }) => {
  const words = useMemo(() => localCopyWords(html), [html])
  return (
    <div className="local-copy-words" dir="auto">
      {words}
    </div>
  )
}

const toSeconds = (ms: number) => Math.floor(ms / 1000)

// Anyone can click and then take a screenshot, so the box itself says whose
// copy it is, beside the words, and a long copy says it at its end too, so a
// picture of its lower part still does
const LABEL =
  'Local copy, kept by your Reveddit Real-Time extension in this browser'
const LONG_COPY = 1200

export const LocalCopyBox = ({ copy }: { copy: Copy }) => (
  <div className="local-copy">
    <div className="local-copy-label">{LABEL}</div>
    <div className="local-copy-byline">
      <span className="local-copy-author">{copy.author || '[unknown]'}</span>
      {Number.isFinite(copy.score) && (
        <span>
          {prettyScore(copy.score)} point{copy.score !== 1 && 's'}
        </span>
      )}
      {Number.isFinite(copy.created) && (
        <Time created_utc={toSeconds(copy.created)} />
      )}
      <Time created_utc={toSeconds(copy.readAt)} prefix="kept " />
    </div>
    <KeptWords html={copy.html} />
    {copy.html.length >= LONG_COPY && (
      <div className="local-copy-label local-copy-end">{LABEL}</div>
    )}
  </div>
)

// 'off' comes only from builds before the extension answered it as not_found
const REFUSALS = new Map([
  ['not_found', 'Your extension no longer has a copy of this comment.'],
  ['off', 'Keeping copies is switched off in your extension.'],
])

// A removed comment the extension holds a copy of: its words show only after
// a click, so nobody mistakes them for what this site archived. The copy stays
// in this state alone, never in the site's comment data.
const LocalCopy = ({ id }: { id: string }) => {
  const [copy, setCopy] = useState<Copy | null>(null)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  if (copy) {
    return <LocalCopyBox copy={copy} />
  }
  const show = async () => {
    setAsking(true)
    setError('')
    const answer = await localCopy(id)
    setAsking(false)
    if ('error' in answer) {
      setError(answer.error)
    } else {
      setCopy(answer.copy)
    }
  }
  const final = REFUSALS.has(error)
  return (
    <div className="local-copy-ask">
      {!final && (
        <button
          type="button"
          className="btn small"
          onClick={show}
          disabled={asking}
        >
          Show your extension's local copy
        </button>
      )}
      {error && (
        <span className="local-copy-error">
          {REFUSALS.get(error) || "Your extension didn't answer. Try again."}
        </span>
      )}
    </div>
  )
}

export default LocalCopy
