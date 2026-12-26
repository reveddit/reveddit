// What only its owner sees of an item on their own list, as the extension
// passes it on (since 0.0.6.6): the words of what was removed, and that others
// see a comment collapsed. It stays in this page, and nothing sends it anywhere.
export const showOwnersView = item => {
  if (item.reveddit_own_body) {
    item.body = item.reveddit_own_body
  }
  if (item.reveddit_own_selftext) {
    item.selftext = item.reveddit_own_selftext
  }
  if (item.reveddit_collapsed) {
    item.collapsed = true
  }
}
