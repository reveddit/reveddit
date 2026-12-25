# Handover

Finish the new look of reveddit.com on this branch. Commit and push only here. Nothing may go live (no merge to master, no deploy) until the owner says it is complete. Commit messages: one title line, no AI attribution.

Start with README.md in this folder.

## Where it stands

Every page is built and was checked at 320 to 1720 px, in both themes, in Chromium and WebKit: user, thread, subreddit, history, info, search, home, F.A.Q., about, add-ons, 404. Then two reviewers went through it and found 24 and 25 problems. About half of the fixes are in. They compile, the 314 tests pass and the user pages open without script errors, but nothing else has been tested since. `git diff b8f857c` shows everything since the last handover.

Already fixed, still to be tried out (each was a finding):

- Addresses: endless reload with an apostrophe in a filter; `%` in a filter; links to profile posts; a filter lost from the address after Back on a phone; saved filters that couldn't be overruled; "Show all" switched off by choosing a reason; "Clear all" with a saved sort; choosing a kind keeps the other filters, a random user drops them.
- The list: words in a post's own text are found; `&`, `<`, `>` are found; posts are measured by their own points, age and length; examples that are harder to see also show while reasons are hidden; "What happened" and the labels agree on what Reddit's staff, its spam filter, a mod or a bot removed; the headline names a chosen reason (`components/foundByReason.ts`); "Show all" is hidden where it changes nothing.
- User page: only one's own page counts comments (`isOwnPage` in `pages/user/index.tsx`); more loads at the very end only; links to one item that isn't loaded yet; accounts without facts; the search under removed comments survives "Show all"; a corrected sort stays for the next page.
- Menus on a phone close with Back; help opened from a menu leads back to it; number fields take "1,000" and "1k" and say what isn't a number; a flair's field shows the flair.
- The look-up box opens names where an API key is set, and one page instead of ten.

## Left from the two reviews

**When something doesn't load**

1. `pages/user/EndOfList.tsx`: say why (`getTrouble(loadProblem?.message)` from `components/Problem.tsx`, title and words). "Try again" goes on with all when `state.all`, and first calls `endBridgePause()` (`api/reddit/bridge.ts`, there but unused). Numbers with commas (`count` in `components/found.ts`). After "Load older ones" the keyboard's focus goes to the first new item. "Load all" stays while a page loads: it sets `all` in the state, and `getItems` in `data_processing/user.ts` reads it when its page has come.
2. `components/Problem.tsx`: with an API key set and `HTTP 429`, `HTTP 5xx` or `network error`, don't say that the extension is missing or the key is bad (only `token mint failed`, 401 and 403 mean that). Add an entry for `not running` (turned off while the page was open). `no response` should say: this page got no answer from Reveddit Real-Time; if it was just updated or turned off, reload the page.
3. `api/reddit/extensionStatus.ts`: `noteExtensionStopped` also has to take away the stamps and the page's mark. Look again when someone comes back to the page (`visibilitychange`, `focus`, a `storage` event): a mark, a stamp, or an answer from `chrome.runtime` means it runs now. A page that failed for want of it then reloads itself, once a minute at most.
4. `components/Strip.tsx`, OffLine: leave out "and this site can't reach Reddit" when an API key works.
5. `data_processing/accounts.ts`: ask for each account once. On a user page take age and karma from `user_about` instead.

**Boxes and keyboard**

6. `components/ui/Dialog.tsx`, `sass/dialog.sass`: hold the page still under a dialog at every width (`overflow: hidden` on the body, `scrollbar-gutter: stable` on html), and focus the part that scrolls (`.body`) after opening.
7. `components/modals/Settings.tsx`: render the API key form only while its fold is open. The age and karma setting shows on a user page in the headline, so its help should say so.

**Phone and text**

8. `sass/page.sass`: "Copy link" lies over the time span at 360 and 390 px. Give the line room when there is a button.
9. A card's More menu (z-index 20) must lie above the Filters button (30).
10. A message at the bottom covers the Filters button on a phone: put it above.
11. `sass/markdown.sass`: tables break words letter by letter (`overflow-wrap: normal` in tables). `dir="auto"` on comment text, post text and titles, with `padding-inline-start` and `border-inline-start` for lists and quotes.
12. No gap between "OP, mod" or "Admin" and a flair. "1 seconds ago" and negative seconds (`getPrettyTimeLength` in `utils.tsx`).
13. Windows high contrast with a light palette: the dark theme's logo nearly disappears, and the Filters button has no edge.
14. Settings in light: the "Save" button measured 3.16 to 1, perhaps only while the box fades in. Check.

**Small ones**

15. `components/common/itemAddresses.ts`: a comment without `permalink` must not take the list down.
16. `components/comment/Comment.tsx`: the message for a removed comment's direct link should be "Link copied. Others can't see it there, because it was removed."
17. `pages/thread/redirect`: a wrong one-word address has the tab title "reveddit" instead of "Page not found".

Left as they are, on purpose: the age and karma of an account only beside names with a role on user pages, `tags=mod` links, 18+ posts without a mark (as on today's site), and what cards no longer show (thumbnails, the fold, who wrote the post above a comment).

One case has to wait for the extension's next version: a moderator sees marks on someone else's page for what was removed in their own subreddits, and the site takes that page for their own.

## Then

- Small tests for the new rules: addresses and saved filters (`state.ts`), list rules (`listing.ts`), headlines (`foundByReason.ts`), numbers and flairs (`filters/fields.tsx`, `getExactWords`).
- Repeat the reviewers' findings, one by one.
- `sweep.mjs` in both engines, with the extension running, missing and off; `axe.mjs`; keyboard; high contrast; `addresses.mjs`; with an API key (`apikey: true` and `'refused'`); with `info: 'ok'` (normally `/api/info` is refused, as Reddit does since October 24).
- Firefox, if it can be had. Not checked by anyone yet: Edge, a real phone or iPad, a screen reader, Reddit's real answers.
- Delete this folder last.

## Picks

Artifact 6df94435-4518-423d-86f9-64087dfb0d02, collections `picks`, `audit`, `answers`. Never change the entries there. Read them again before finishing. Unanswered so far:

- `picks` r4-ban and r4-tell: what one's own page and the extension say when an account is shadowbanned. Build nothing of it until picked. It needs the extension's next version.
- `audit` t3-restore, t3-preserve, t3-what, t3-shadow, t3-words, t3-unknown, t3-limits, t4-deleted: yes means the new help text (`mock/help-texts.js`; t4-deleted, for the F.A.Q.'s "Does Reveddit show user-deleted content?": "Reddit overwrites the titles and links of posts about three months after their authors deleted them. Reveddit used to fill them in from an archive, and can't any more."). Otherwise today's text stays.
- `answers` marks3, edge3.

## Rules

Mockups before anything new: ask before changing how something looks. Red only for removals, and removals always red. No em-dashes, plain words, "subreddit" and not "community". Explain Reddit, don't villainize it. No added requests to Reddit, except the button that looks for replies under removed comments. One list, one order. No notes on one's own page, one line on others'. Nothing dropped silently. Never open reddit.com. "Awaiting moderator approval" only where Reddit says so.

## Still owed in the final reply

- Two choices about shadowbans to pick. The extension can tell for one's own account, the site alone can't.
- "marks": the extension's next version would hand the site three things it already knows, without new requests: one's own removed words, which comments are collapsed for others, and that the page is one's own.
- The two swapped shadowban links were in the F.A.Q. under "What is a shadowban?". They are fixed.
- Edge installs from Chrome's store only after "Allow extensions from other stores" is switched on.
- What long-time users will notice. Lists: locked, approved and author-deleted items only under "Show all" or by name; the karma graph only on history pages; no thumbnails; plainer sort names. Home: no large article picture, "Site usage" or Donate text; News shows 3 of 25. F.A.Q.: answers folded, 20 instead of 24, old addresses work. Threads: new names for links; only "Save this link" and "Copy link" copy; on phones, matches deeper than four levels show. Pages that Reddit's October change took away say so.
- What was not checked (above).
