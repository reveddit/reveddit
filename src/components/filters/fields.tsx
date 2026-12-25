import React, { useEffect, useRef, useState } from 'react'
import { useGlobalStore } from 'state'
import { usePageType } from 'contexts/page'
import { Icon, IconName } from 'components/ui/Icon'

const DELAY_MS = 250

const asIs = (text: string) => text

// What is typed goes to the filters, and to the address, once typing pauses.
// clean: what of it counts, show: how what is in use reads
const useTyped = (name: string, { clean = asIs, show = asIs } = {}) => {
  const { state, selection_update } = useGlobalStore()
  const page_type = usePageType()
  const inUse = String(state[name] ?? '')
  const [text, setText] = useState(show(inUse))
  const timer = useRef(0)
  const waiting = useRef<string | null>(null)

  const use = () => {
    window.clearTimeout(timer.current)
    if (waiting.current !== null) {
      selection_update(name, clean(waiting.current), page_type)
      waiting.current = null
    }
  }

  // changed elsewhere, by a click on a flair or by "Clear"
  useEffect(() => {
    if (waiting.current === null && clean(text) !== inUse) {
      setText(show(inUse))
    }
  }, [inUse])

  // what never counted goes too
  useEffect(() => {
    if (state.numTimesCleared) {
      window.clearTimeout(timer.current)
      waiting.current = null
      setText('')
    }
  }, [state.numTimesCleared])

  // the box it is in can close before typing has paused
  useEffect(() => use, [])

  const change = (text: string) => {
    setText(text)
    waiting.current = text
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(use, DELAY_MS)
  }

  return { text, change, isTyping: waiting.current !== null }
}

export const TextField = ({
  name,
  label,
  icon = undefined,
  className = '',
  show = undefined,
}: {
  name: string
  label: string
  icon?: IconName
  className?: string
  show?: (inUse: string) => string
}) => {
  const { text, change } = useTyped(name, { show })
  return (
    <label className={`field ${className}`}>
      {icon && <Icon name={icon} small />}
      <input
        type="text"
        value={text}
        placeholder={label}
        aria-label={label}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onChange={e => change(e.target.value)}
      />
    </label>
  )
}

const THOUSANDS = { '': 1, k: 1e3, m: 1e6 }

// "1,000", "1k" and "1.5 k" are numbers too. What isn't one gives ''.
export const toNumber = (text: string, round = Math.ceil) => {
  const [, digits, unit] =
    text
      .replace(/[,\s]/g, '')
      .toLowerCase()
      .match(/^(-?\d*\.?\d+)([km]?)$/) || []
  return digits ? String(round(Number(digits) * THOUSANDS[unit])) : ''
}

export const NumberField = ({ name, label, hint, autoFocus = false }) => {
  const isMost = name.endsWith('_max')
  const { text, change, isTyping } = useTyped(name, {
    clean: text => toNumber(text, isMost ? Math.floor : Math.ceil),
  })
  const isWrong = !isTyping && Boolean(text.trim()) && !toNumber(text)
  return (
    <div>
      <label className="field">
        <input
          type="text"
          value={text}
          placeholder={hint}
          aria-label={`${label}, ${hint.toLowerCase()}`}
          aria-invalid={isWrong}
          autoFocus={autoFocus}
          onChange={e => change(e.target.value)}
        />
      </label>
      {isWrong && (
        <p className="error-text" role="alert">
          Not a number
        </p>
      )}
    </div>
  )
}
