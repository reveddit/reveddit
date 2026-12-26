import { createContext, useContext } from 'react'
import { ThreadView } from 'data_processing/threadView'

const ThreadContext = createContext<ThreadView | null>(null)

// Which comments the page shows, and how
export const useThreadView = () => {
  const view = useContext(ThreadContext)
  if (!view) {
    throw new Error('useThreadView must be used within a ThreadViewProvider')
  }
  return view
}

export const ThreadViewProvider = ThreadContext.Provider
export default ThreadContext
