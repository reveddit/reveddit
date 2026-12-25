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

// The age and karma of everyone on the page. A setting, a filter or a sort
// asks for it: one request to Reddit per 200 accounts.
export const lookUpAccounts = async global => {
  const { items, threadPost, author_fullnames: known } = global.getState()
  const ids = new Set<string>()
  for (const { author_fullname } of [...items, threadPost]) {
    if (author_fullname && !known[author_fullname]) {
      ids.add(author_fullname)
    }
  }
  if (!ids.size) return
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
