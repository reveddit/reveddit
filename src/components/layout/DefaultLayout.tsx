import React, { Suspense, useEffect, useState } from 'react'
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useParams,
} from 'react-router-dom'
import { ModalProvider, DialogContent } from 'contexts/modal'
import { PageTypeProvider } from 'contexts/page'
import { useBackToClose } from 'hooks/useBackToClose'
import ErrorBoundary from 'components/ErrorBoundary'
import Header from 'components/common/Header'
import { getDialogForHash } from 'components/layout/dialogs'
import { Bones } from 'components/LoadState'
import { Footer } from 'components/Footer'
import { Strip } from 'components/Strip'
import { Dialog } from 'components/ui/Dialog'
import { Toast } from 'components/ui/Toast'

export const pageTypes = {
  aggregations: 'aggregations',
  subreddit_posts: 'subreddit_posts',
  subreddit_comments: 'subreddit_comments',
  missing_comments: 'missing_comments',
}

interface OpenDialog extends DialogContent {
  hash: string
  // the page was opened with the dialog's hash in its address
  inAddress?: boolean
}

// What every page has around it. It stays as people go from page to page.
const DefaultLayout = ({
  component: Component,
  title = '',
  hasOwnFooter = false,
  // the states of the extension that the page itself speaks of
  ownStates = undefined,
  ...props
}: any) => {
  const params = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const keepEntry = useBackToClose(Boolean(dialog), () => setDialog(null), {
    hash: dialog?.hash,
    inAddress: dialog?.inAddress,
  })

  const openModal = ({ hash = '', ...dialog }) => {
    const shown = hash ? getDialogForHash(hash) : (dialog as DialogContent)
    if (shown) {
      setDialog({ ...shown, hash })
    }
  }
  const closeModal = () => setDialog(null)
  const followLink = () => {
    keepEntry()
    setDialog(null)
  }

  useEffect(() => {
    // links that were escaped twice
    const search = window.location.search.replace(/amp;/g, '')
    if (window.location.search !== search) {
      window.history.replaceState({}, '', search + window.location.hash)
    }
  }, [])

  useEffect(() => {
    if (title) {
      document.title = title
    }
    // Back and forward go to where the page was left, a # to its place
    if (navigationType !== 'POP' && !location.hash) {
      window.scrollTo(0, 0)
    }
    return () => {
      keepEntry()
      setDialog(null)
    }
  }, [location.pathname])

  useEffect(() => {
    const hash = location.hash.replace('#', '')
    const shown = getDialogForHash(hash)
    if (shown) {
      setDialog({ ...shown, hash, inAddress: true })
    }
  }, [location.pathname, location.hash])

  const page = {
    ...props,
    match: { params },
    location,
    history: {
      push: (to, state) => navigate(to, { state }),
      replace: (to, state) => navigate(to, { replace: true, state }),
    },
  }

  return (
    <PageTypeProvider value={props.page_type}>
      <ModalProvider value={{ openModal, closeModal }}>
        <Strip ownStates={ownStates} />
        <Header />
        <main className="main">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<Bones />}>
              <Component {...page} openGenericModal={openModal} />
              {!hasOwnFooter && <Footer />}
            </Suspense>
          </ErrorBoundary>
        </main>
      </ModalProvider>
      {dialog && (
        <ModalProvider value={{ openModal, closeModal, followLink }}>
          <Dialog title={dialog.title} close={closeModal} wide={dialog.isWide}>
            {dialog.content}
          </Dialog>
        </ModalProvider>
      )}
      <Toast />
    </PageTypeProvider>
  )
}

export default DefaultLayout
