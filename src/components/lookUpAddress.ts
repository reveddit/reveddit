import { PATH_STR_SUB, PATH_STR_USER } from 'utils'

// Where what someone typed or pasted into a look-up box leads: a name, a
// subreddit, or a link from Reddit, this site or any other.

type LookUpResult =
  | { address: string; problem?: undefined }
  | { address?: undefined; problem: string }

const APP_LINK_PROBLEM =
  "Links shared from Reddit's app don't say which post they lead to. Open it on Reddit, then paste the address from there."
const UNCLEAR_PROBLEM = "That doesn't look like a name, a subreddit or a link."

const withoutGoogleAmp = (text: string) =>
  text.replace(/^(https?:\/\/)www\.google\.com\/amp(\/[^.]*)*\/(amp\.)?/i, '$1')

// search: what follows the path, from the ? or # on
const lookUpPath = (
  path: string,
  search = '',
  loadsAll = false
): LookUpResult => {
  const [, kind = '', name = '', rest = ''] =
    path.match(/^\/*([^/]+)\/+([^/]+)\/*(.*)$/) || []
  if (/^(u|user|y)$/i.test(kind)) {
    const userPath = `${PATH_STR_USER}/${name.toLowerCase()}/`
    if (rest) {
      return { address: userPath + rest + search }
    }
    return { address: userPath + (loadsAll ? '?all=true' : '') }
  }
  if (/^[rv]$/i.test(kind)) {
    const subredditPath = `${PATH_STR_SUB}/${name}/`
    if (/^s\//i.test(rest)) {
      return { problem: APP_LINK_PROBLEM }
    }
    if (/^c[a-z]*\/?$/i.test(rest)) {
      return { address: subredditPath + 'comments/' }
    }
    if (rest) {
      return { address: subredditPath + rest + search }
    }
    return { address: subredditPath + '?localSort=num_comments' }
  }
  if (/^\/*$/.test(path)) {
    return { problem: UNCLEAR_PROBLEM }
  }
  return { address: '/' + path.replace(/^\/+/, '') + search }
}

const lookUpLink = (text: string, loadsAll: boolean): LookUpResult => {
  let link: URL
  try {
    link = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text)
  } catch {
    return { problem: UNCLEAR_PROBLEM }
  }
  const { hostname, pathname, search, hash } = link
  if (/(^|\.)(reddit|revddit|reveddit)\.com$/.test(hostname)) {
    return lookUpPath(pathname, search + hash, loadsAll)
  }
  // redd.it/abc is a thread, i.redd.it/abc.png a picture
  if (/^(www\.)?redd\.it$/.test(hostname)) {
    return lookUpPath(pathname)
  }
  if (/^\/*$/.test(pathname) && !search && !/^https?:/i.test(text)) {
    return { address: `/domain/${hostname}/` }
  }
  return { address: '/info/?url=' + encodeURIComponent(text) }
}

export const lookUpAddress = (
  typed: string,
  {
    bareNameIs = 'user',
    loadsAll = false,
  }: { bareNameIs?: 'user' | 'subreddit'; loadsAll?: boolean } = {}
): LookUpResult => {
  const text = withoutGoogleAmp(typed.trim())
  if (/^\/|^(u|user|y|r|v)\//i.test(text)) {
    const [, path, search] = text.match(/^([^?#]*)(.*)$/)
    return lookUpPath(path, search, loadsAll)
  }
  if (/^[\w-]+$/.test(text)) {
    const prefix = bareNameIs === 'user' ? 'u/' : 'r/'
    return lookUpPath(prefix + text, '', loadsAll)
  }
  if (/^\S+\.\S+$/.test(text)) {
    return lookUpLink(text, loadsAll)
  }
  return { problem: UNCLEAR_PROBLEM }
}
