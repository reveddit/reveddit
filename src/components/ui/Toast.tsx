import React from 'react'
import { create } from 'zustand'

const useToast = create(() => ({ text: '', count: 0 }))

let hiding = 0

// Says what just happened, for as long as it takes to read
export const showToast = (text: string) => {
  window.clearTimeout(hiding)
  useToast.setState(({ count }) => ({ text, count: count + 1 }))
  hiding = window.setTimeout(
    () => useToast.setState({ text: '' }),
    1500 + text.length * 50
  )
}

export const Toast = () => {
  const { text, count } = useToast()
  return (
    <div role="status">
      {text && (
        <div className="toast" key={count}>
          {text}
        </div>
      )}
    </div>
  )
}

export default Toast
