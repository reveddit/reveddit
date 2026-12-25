import React from 'react'
import { Icon } from 'components/ui/Icon'

// One line of a menu or a list of filters.
// pick:  one of several, in a menu that closes with it
// radio: one of several, in a list that stays open
// check: any number of them
export const Option = ({
  type = 'pick',
  checked,
  count = undefined,
  onClick,
  disabled = false,
  children,
}: {
  type?: 'pick' | 'radio' | 'check'
  checked: boolean
  count?: number
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) => (
  <button
    type="button"
    className={`option ${count === 0 ? 'none' : ''}`}
    role={type === 'check' ? 'checkbox' : 'radio'}
    aria-checked={checked}
    onClick={onClick}
    disabled={disabled}
  >
    {type === 'pick' ? (
      <Icon name="check" className="tick" />
    ) : (
      <span className={`box ${type === 'radio' ? 'round' : ''}`}>
        {type === 'check' && <Icon name="check" />}
      </span>
    )}
    <span className="words">{children}</span>
    {count !== undefined && <span className="count">{count}</span>}
  </button>
)

// On or off, by itself
export const Switch = ({
  checked,
  onChange,
  className = 'switch',
  children,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
  children: React.ReactNode
}) => (
  <button
    type="button"
    className={className}
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
  >
    {children}
  </button>
)

export const Knob = () => <span className="knob" />

export default Option
