import './sass/index.sass'
// what index.html shows until here
document.getElementById('boot').remove()
import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'
import DefaultLayout, { pageTypes } from 'components/layout/DefaultLayout'
import ErrorBoundary from 'components/ErrorBoundary'
import {
  PATH_STR_SUB,
  PATH_STR_USER,
  PATHS_ALT_SUB,
  PATHS_ALT_USER,
  SimpleURLSearchParams,
} from 'utils'
import { urlParamKeys_textFilters } from 'state'
import { ExtensionRedirect } from 'components/ui/Extensions'
import { old_reddit } from 'api/reddit'
import { startExtensionCheck } from 'api/reddit/extensionStatus'

const PARAMKEYS_DONT_REMOVE_BACKSLASH = new Set(
  Object.values(urlParamKeys_textFilters)
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then(() => {
        // Reload once when a new service worker takes control so users
        // get updated code on a single refresh instead of closing all tabs.
        // Skip the first controllerchange on uncontrolled pages: that's
        // clientsClaim() claiming a first visit, whose content just came from
        // the network, not an update.
        let hadController = Boolean(navigator.serviceWorker.controller)
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController) {
            hadController = true
            return
          }
          window.location.reload()
        })
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError)
      })
  })
}

const User = lazy(() => import('pages/user'))
const LookUpUser = lazy(() => import('pages/look-up'))
const LookUpSubreddit = lazy(() =>
  import('pages/look-up').then(pages => ({ default: pages.LookUpSubreddit }))
)
const About = lazy(() => import('pages/about'))
const About_faq = lazy(() => import('pages/about/faq'))
const About_contact = lazy(() => import('pages/about/contact'))
const About_donate = lazy(() => import('pages/about/donate'))
const About_redditChange = lazy(() => import('pages/about/reddit-change'))
const About_redditLogin = lazy(() => import('pages/about/reddit-login'))
const About_extensionPrivacy = lazy(
  () => import('pages/about/extension-privacy')
)
const UpdateHelp = lazy(() => import('pages/about/update-help'))
const AddOns = lazy(() => import('pages/about/AddOns'))
const Info = lazy(() => import('pages/info'))
const SubredditPosts = lazy(() => import('pages/subreddit'))
const SubredditSticky = lazy(() => import('pages/subreddit/sticky'))
const SubredditComments = lazy(() => import('pages/subreddit/comments'))
const Aggregations = lazy(() => import('pages/subreddit/aggregations'))
const Thread = lazy(() => import('pages/thread'))
const ThreadRedirect = lazy(() => import('pages/thread/redirect'))
const NotFound = lazy(() => import('pages/404'))
const Random = lazy(() => import('pages/about/random'))

// Reads current location and performs a pathname.replace redirect
const RouteRedirectWithParams = ({ search, replace }) => {
  const location = useLocation()
  return (
    <Navigate
      replace
      to={{ ...location, pathname: location.pathname.replace(search, replace) }}
    />
  )
}

const getAltRoutes = (alt_paths, replace_path) => {
  return alt_paths.map(altPath => (
    <Route
      key={altPath}
      path={`${altPath}/*`}
      element={
        <RouteRedirectWithParams
          search={new RegExp(altPath)}
          replace={replace_path}
        />
      }
    />
  ))
}

// Normalizes URLs (trailing slashes, double slashes, backslashes, etc.)
// before handing off to the route tree. Must be inside BrowserRouter.
const URLNormalizer = ({ children }) => {
  const location = useLocation()

  // Redirect bare https?:// URLs to the info page
  if (location.pathname.match(/^\/+https?:\/\//)) {
    return (
      <Navigate
        replace
        to={{
          ...location,
          pathname: '/info/',
          search:
            '?url=' +
            encodeURIComponent(
              location.pathname.replace(/^\/+/, '') + location.search
            ),
        }}
      />
    )
  }

  //replace double slashes // and paths that don't end in slash with a single slash
  //also convert paths ending in /.compact to /
  let pathname = location.pathname
    .replace(/\/\/+|([^/])$|\/\.compact$/g, '$1/')
    .replace(/\\/g, '')

  //new reddit's fancy editor has a bug, when you write a URL w/out formatting and switch to markdown, it inserts a \ before all _
  //so, remove \ from add_user param (don't want to remove \ from text filter params like keywords or flair)
  let search = location.search
  if (location.search.match(/\\|%5C/)) {
    const params = new SimpleURLSearchParams(location.search)
    params.removeBackslash(PARAMKEYS_DONT_REMOVE_BACKSLASH)
    search = params.toString()
  } else {
    const match = pathname.match(/^\/(user|u|y)\/([^/]+)(.*)/)
    if (match) {
      if (match[2] === 'me') {
        window.location.replace(
          old_reddit + '/user/me' + match[3] + window.location.search
        )
        return null
      }
      // remove ! from usernames. bot inserts them to avoid automod matches on usernames
      pathname = pathname.replace(/!/g, '')
    }
  }

  if (pathname !== location.pathname || search !== location.search) {
    return <Navigate replace to={{ ...location, search, pathname }} />
  }

  return children
}

const profile_search = new RegExp('^' + PATH_STR_USER + '/')
const profile_replace = PATH_STR_SUB + '/u_'

// Old links to a part of the home page, such as /about/#say
const ToHome = () => {
  const { search, hash } = useLocation()
  return <Navigate replace to={{ pathname: '/', search, hash }} />
}

const App = () => (
  <BrowserRouter
    future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
  >
    <URLNormalizer>
      <ErrorBoundary>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/about" element={<ToHome />} />
            <Route
              path={PATH_STR_USER + '/:user/posts/*'}
              element={
                <RouteRedirectWithParams
                  search={/\/posts/}
                  replace="/submitted"
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/controversial/*'}
              element={
                <RouteRedirectWithParams
                  search={/\/controversial/}
                  replace="/history"
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/top/*'}
              element={
                <RouteRedirectWithParams search={/\/top/} replace="/history" />
              }
            />
            {getAltRoutes(PATHS_ALT_USER, PATH_STR_USER)}
            {getAltRoutes(PATHS_ALT_SUB, PATH_STR_SUB)}
            <Route
              path="/api/info/*"
              element={
                <RouteRedirectWithParams
                  search={/\/api\/info/}
                  replace="/info"
                />
              }
            />
            <Route
              path="/gallery/*"
              element={
                <RouteRedirectWithParams search={/\/gallery/} replace="" />
              }
            />
            <Route
              path="/faq"
              element={<Navigate replace to="/about/faq/" />}
            />
            <Route
              path="/about/f.a.q."
              element={
                <RouteRedirectWithParams search="/f.a.q." replace="/faq" />
              }
            />
            <Route
              path="/submit"
              element={
                <RouteRedirectWithParams search="/submit" replace="/info" />
              }
            />
            <Route
              path="/"
              element={
                <DefaultLayout
                  component={About}
                  title="Reveddit"
                  hasOwnFooter
                  ownStates={['absent', 'not-running']}
                />
              }
            />
            <Route
              path="/about/faq/*"
              element={
                <DefaultLayout
                  component={About_faq}
                  title="Frequently asked questions"
                  hasOwnFooter
                />
              }
            />
            <Route
              path="/about/contact/*"
              element={
                <DefaultLayout component={About_contact} title="Contact" />
              }
            />
            <Route
              path="/about/donate/*"
              element={
                <DefaultLayout component={About_donate} title="Donate" />
              }
            />
            <Route
              path="/about/reddit-change/*"
              element={
                <DefaultLayout
                  component={About_redditChange}
                  title="Why Reveddit is an extension now"
                />
              }
            />
            <Route
              path="/about/reddit-login/*"
              element={
                <DefaultLayout
                  component={About_redditLogin}
                  title="Reddit's login screen and the Reveddit extension"
                />
              }
            />
            <Route
              path="/about/extension-privacy/*"
              element={
                <DefaultLayout
                  component={About_extensionPrivacy}
                  title="Reveddit Real-Time extension privacy"
                />
              }
            />
            <Route
              path="/update-help/*"
              element={
                <DefaultLayout
                  component={UpdateHelp}
                  title="Extension update help"
                />
              }
            />
            <Route
              path="/add-ons/direct"
              element={<DefaultLayout component={ExtensionRedirect} />}
            />
            <Route
              path="/add-ons/linker"
              element={
                <DefaultLayout component={ExtensionRedirect} extCode="linker" />
              }
            />
            <Route
              path="/add-ons/real-time"
              element={
                <DefaultLayout component={ExtensionRedirect} extCode="rt" />
              }
            />
            <Route
              path="/add-ons/*"
              element={
                <DefaultLayout
                  component={AddOns}
                  title="Add-ons"
                  ownStates={['absent']}
                />
              }
            />
            <Route
              path="/info/*"
              element={<DefaultLayout page_type="info" component={Info} />}
            />
            <Route
              path="/search/*"
              element={<DefaultLayout page_type="search" component={Info} />}
            />
            <Route
              path="/random"
              element={<DefaultLayout component={Random} title="Random user" />}
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/x'}
              element={<DefaultLayout component={Random} title="Random user" />}
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/history/*'}
              element={
                <DefaultLayout
                  page_type={pageTypes.aggregations}
                  component={Aggregations}
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/missing-comments/*'}
              element={
                <DefaultLayout
                  page_type={pageTypes.missing_comments}
                  component={SubredditComments}
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/about/sticky'}
              element={
                <DefaultLayout page_type="sticky" component={SubredditSticky} />
              }
            />
            <Route
              path={
                PATH_STR_SUB +
                '/:subreddit/comments/:threadID/:urlTitle/:commentID'
              }
              element={<DefaultLayout page_type="thread" component={Thread} />}
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/comments/:threadID/:urlTitle'}
              element={<DefaultLayout page_type="thread" component={Thread} />}
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/comments/:threadID'}
              element={<DefaultLayout page_type="thread" component={Thread} />}
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/comments/*'}
              element={
                <DefaultLayout
                  page_type="subreddit_comments"
                  component={SubredditComments}
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/duplicates/:threadID'}
              element={
                <DefaultLayout page_type="duplicate_posts" component={Info} />
              }
            />
            <Route
              path={PATH_STR_SUB + '/:subreddit/*'}
              element={
                <DefaultLayout
                  page_type={pageTypes.subreddit_posts}
                  component={SubredditPosts}
                />
              }
            />
            <Route
              path={PATH_STR_SUB + '/'}
              element={
                <DefaultLayout
                  page_type="blank_subreddit"
                  component={LookUpSubreddit}
                  title="Look up a subreddit"
                />
              }
            />
            <Route
              path="/comments/:threadID/:title?/:commentID?"
              element={
                <DefaultLayout page_type="thread" component={ThreadRedirect} />
              }
            />
            <Route
              path="/comments/*"
              element={
                <DefaultLayout
                  page_type="blank_subreddit_comments"
                  component={LookUpSubreddit}
                  title="Look up a subreddit"
                  is_comments_page={true}
                />
              }
            />
            <Route
              path="/domain/all"
              element={
                <DefaultLayout component={NotFound} title="Page not found" />
              }
            />
            <Route
              path="/domain/:domain/*"
              element={
                <DefaultLayout
                  page_type="domain_posts"
                  component={SubredditPosts}
                />
              }
            />
            <Route
              path={PATH_STR_USER + '/:user/comments/:threadID/*'}
              element={
                <RouteRedirectWithParams
                  search={profile_search}
                  replace={profile_replace}
                />
              }
            />
            <Route
              path={PATH_STR_USER + '/:user/duplicates/:threadID/*'}
              element={
                <RouteRedirectWithParams
                  search={profile_search}
                  replace={profile_replace}
                />
              }
            />
            <Route
              path={PATH_STR_USER + '/:user/:kind'}
              element={<DefaultLayout page_type="user" component={User} />}
            />
            <Route
              path={PATH_STR_USER + '/:user/*'}
              element={<DefaultLayout page_type="user" component={User} />}
            />
            <Route
              path={PATH_STR_USER + '/'}
              element={
                <DefaultLayout
                  page_type="blank_user"
                  component={LookUpUser}
                  title="Look up a user"
                />
              }
            />
            <Route
              path="/:threadID"
              element={
                <DefaultLayout page_type="thread" component={ThreadRedirect} />
              }
            />
            <Route
              path="*"
              element={
                <DefaultLayout component={NotFound} title="Page not found" />
              }
            />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </URLNormalizer>
  </BrowserRouter>
)

// Clear any stale content in the root element before mounting.
const rootElement = document.getElementById('app')
rootElement.textContent = ''
// Before rendering, so the first paint already uses its prediction
startExtensionCheck()
createRoot(rootElement).render(<App />)
