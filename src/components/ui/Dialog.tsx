import React from 'react'
import Modal from 'react-modal'
import { Icon } from 'components/ui/Icon'

Modal.setAppElement('#app')

const CloseButton = ({ onClick }) => (
  <button
    type="button"
    className="icon-button large"
    aria-label="Close"
    onClick={onClick}
  >
    <Icon name="close" />
  </button>
)

// A box over the page, for settings and for what a label means
export const Dialog = ({ title, close, wide = false, children }) => (
  <Modal
    isOpen
    onRequestClose={close}
    className={`dialog ${wide ? 'wide' : ''}`}
    overlayClassName="scrim"
    contentLabel={title}
  >
    <div className="head">
      <h2>{title}</h2>
      <CloseButton onClick={close} />
    </div>
    <div className="body">{children}</div>
  </Modal>
)

// The same on a phone, from the bottom edge, with one button to go on
export const Sheet = ({ title, close, headButton, done, children }) => (
  <Modal
    isOpen
    onRequestClose={close}
    className="sheet"
    overlayClassName="scrim"
    contentLabel={title}
  >
    <div className="head">
      <h2>{title}</h2>
      <div className="right">
        {headButton}
        <CloseButton onClick={close} />
      </div>
    </div>
    <div className="body">{children}</div>
    <div className="foot">
      <button type="button" className="btn main" onClick={close}>
        {done}
      </button>
    </div>
  </Modal>
)
