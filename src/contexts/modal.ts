import React from 'react'

export interface DialogContent {
  title: string
  content: React.ReactNode
  // a wide one has room for a picture or a video
  isWide?: boolean
}

interface ModalContextValue {
  // Either what to show, or the hash of one of the site's own dialogs, which
  // the address then ends in (components/layout/dialogs.tsx)
  openModal: (dialog: Partial<DialogContent> & { hash?: string }) => void
  closeModal: () => void
  // Only inside a dialog: closes it for a link that leads elsewhere
  followLink?: () => void
}

const ModalContext = React.createContext<ModalContextValue>({
  openModal: () => {},
  closeModal: () => {},
})

export default ModalContext

export const ModalProvider = ModalContext.Provider
