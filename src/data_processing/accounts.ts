import { getAuthorInfoByName } from 'api/reddit'

// Marks the accounts Reddit's answer showed to be a moderator's or staff's, by
// what they wrote as one
export const markModsAndAdmins = global => {
  const { items, threadPost, moderators, authors } = global.getState()
  const marked = { ...authors }
  for (const { author, distinguished, subreddit } of [...items, threadPost]) {
    if (!author) continue
    marked[author] ??= {}
    if (distinguished === 'admin') {
      marked[author].is_admin = true
    } else if (distinguished === 'moderator') {
      const subreddit_lc = subreddit.toLowerCase()
      moderators[subreddit_lc] ??= {}
      moderators[subreddit_lc][author] = true
    }
  }
  return global.setState({ authors: marked, moderators: { ...moderators } })
}

// A user page has one author, and Reddit's answer about the account came with
// it
export const takeAccountFromPage = async global => {
  const { items, user_about, authors, author_fullnames } = global.getState()
  // a page of Reddit's that the extension read may lack the karma
  const { name, created_utc, link_karma, comment_karma } = user_about
  const { author_fullname = '' } =
    items.find(item => item.author_fullname && item.author === name) || {}
  if (!created_utc || !author_fullname || author_fullnames[author_fullname]) {
    return undefined
  }
  const account = {
    name,
    created_utc,
    link_karma,
    comment_karma,
    combined_karma: (link_karma || 0) + (comment_karma || 0),
  }
  return global.setState({
    authors: { ...authors, [name]: { ...authors[name], ...account } },
    author_fullnames: { ...author_fullnames, [author_fullname]: account },
  })
}

// Also the ones there was no answer about, or every page of a list would ask
// for them again
const asked = new Set<string>()

// The age and karma of everyone on the page. A setting, a filter or a sort
// asks for it: one request to Reddit per 200 accounts, and each account once.
export const lookUpAccounts = async global => {
  const { items, threadPost } = global.getState()
  const ids = new Set<string>()
  for (const { author_fullname } of [...items, threadPost]) {
    if (author_fullname && !asked.has(author_fullname)) {
      ids.add(author_fullname)
      asked.add(author_fullname)
    }
  }
  if (!ids.size) return undefined
  const found = await getAuthorInfoByName(Array.from(ids))
  const { authors, author_fullnames } = global.getState()
  const merged = { ...authors }
  for (const [name, info] of Object.entries(found.authors)) {
    merged[name] = { ...merged[name], ...(info as object) }
  }
  return global.setState({
    authors: merged,
    author_fullnames: { ...author_fullnames, ...found.author_fullnames },
  })
}
