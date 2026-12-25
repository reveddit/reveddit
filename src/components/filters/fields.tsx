import React, { useEffect, useRef, useState } from 'react'
import { useGlobalStore } from 'state'
import { usePageType } from 'contexts/page'
import { Icon, IconName } from 'components/ui/Icon'

const DELAY_MS = 250

// What is typed goes to the filters, and to the address, once typing pauses
const useTyped = (name: string, clean = (text: string) => text) => {
  const { state, selection_update } = useGlobalStore()
  const page_type = usePageType()
  const inUse = String(state[name] ?? '')
  const [text, setText] = useState(inUse)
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
      setText(inUse)
    }
  }, [inUse])

  // the box it is in can close before typing has paused
  useEffect(() => use, [])

  const change = (text: string) => {
    setText(text)
    waiting.current = text
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(use, DELAY_MS)
  }

  return { text, change }
}

export const TextField = ({
  name,
  label,
  icon = undefined,
  className = '',
}: {
  name: string
  label: string
  icon?: IconName
  className?: string
}) => {
  const { text, change } = useTyped(name)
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

const cleanNumber = (text: string) =>
  /^-?\d+$/.test(text.trim()) ? text.trim() : ''

export const NumberField = ({ name, label, hint }) => {
  const { text, change } = useTyped(name, cleanNumber)
  return (
    <label className="field">
      <input
        type="text"
        value={text}
        placeholder={hint}
        aria-label={`${label}, ${hint.toLowerCase()}`}
        onChange={e => change(e.target.value)}
      />
    </label>
  )
}
