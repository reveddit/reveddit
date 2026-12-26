# Plan for the extension's 0.0.6.6

Built, not released. The extension's part is on `own-page-and-shadowban` in `reveddit/real-time-extension` (its master is already numbered 0.0.6.6 and not released). The site's is live since December 25, 2026. Move this file before the `site-look` folder is deleted.

## What gets fixed

1. **API key and extension together.** One's own page is read with the key, which can't see what was removed from one's own account. It counts only posts and says "someone else's comments".
2. **Moderators.** Someone else's page with marks for what was removed in the moderator's own subreddits is taken for their own page.
3. **Shadowbans.** The owner picked r4-ban a (a red box in place of the list) and r4-tell b (the popup says it, plus one notification).

All three need the same thing first: the site has to know whether a page is the visitor's own. Today it guesses from the marks on the items (`isOwnPage` in `src/pages/user/index.tsx`).

## Step 1: whose page is it

Extension: a new message, `own-page` with a user name. The answer is `yes`, `no` or `unknown`, and with a `yes` whether the account is hidden from others and since when (step 3). It never names the signed-in account.

- It comes from what the extension has stored (`last_logged_in_user`), so it sends no request to Reddit.
- Private windows answer `unknown`: knowing the account there would take a request.
- Chrome and Edge: `onMessageExternal` in `src/background.ts`. Firefox: the relay in `src/src/content.ts`, which passes on only the fields it lists.

Site: ask before a user page loads, with a short limit. No answer, `unknown`, or a version below 0.0.6.6 means the page behaves as it does now. `localCopies.ts` is the pattern (its own lowest version, both ways to reach the extension).

## Step 2: read one's own page through the extension

In `queryUserPage` (`src/api/reddit/index.ts`), when the answer is `yes`:

- The list is read with `bridgeFetch`, not with the key. Not with `publicFetch` either, which tries JSONP first, and JSONP shows no removals.
- It is the same number of requests, but made with the visitor's own Reddit login, not with their key. The extension's limit (up to 100 in 10 minutes, less after Reddit slowed it down) covers "Load all" (10 for 1,000 items).
- If the extension refuses or is busy, the key reads the page as today. The page then still counts only posts, but no longer says that the comments are someone else's.

When the answer is `no`, everything stays with the key, and `isOwnPage` is `false` whatever the marks say. That fixes the moderators' case. Their marks on single items stay.

## Step 3: shadowban

What the extension has: `reportPublicProfileShadowban` runs when the profile is missing or empty for others while one's own list has items. A profile whose owner hides it is already told apart. What is missing:

- **Since when.** `public_profile_unavailable` keeps only the last time, and only for a missing profile. Add `since` and whether it is missing or empty, keep `since` while the finding repeats, and clear it at the first good check. `isPublicProfileUnavailable` must go on answering only for missing profiles.
- **One's own items.** The bridge answers 404 for one's own missing profile. Add a flag to the request, sent only for "Show my items", that serves them anyway. Without the flag it stays a 404, so the live site doesn't change.

Site: the box from r4-ban a in place of the list, with the date, "Appeal to Reddit", "Show my N items" and the F.A.Q. link. The list is read along with the box, so N is known. If that fails, the button says "Show my items".

Extension: the popup's text and two buttons, and one notification, once per shadowban, after two checks in a row found it. A click opens one's page on reveddit. The two checks are at least 10 minutes apart, because checks can run every minute and two could hit the same hiccup.

## Step 4: what only you see of your own list

The owner said yes to all three parts of `marks3`. The third, that the page is one's own, is step 1.

- One's own removed words come next to `[removed]`, as `reveddit_own_body` and `reveddit_own_selftext`. The site shows them in place of `[removed]`.
- `reveddit_collapsed` marks comments the extension found collapsed for others, unless that check is switched off.
- Both only for a request with `own: true`, and only on the visitor's own list. An older site doesn't ask, and an older extension doesn't send them.
- They go from the extension to the page inside the browser. No server gets them. `own-page.mjs` checks that.

In a thread, one's own removed comments and post show their words too, which the owner asked for as long as Reddit gets no extra request:

- A new message, `own-words`, with the names of the removed items a thread shows. The answer has the words of those that are the visitor's own, and the account's name, because the page shows who wrote a comment.
- It comes from what the extension has stored, so it works however the thread was read, with an API key too.
- Only what the extension's checks found removed, and only in the thread at the page's address. Private windows get none.
- On the site the words stay in the page's state (`src/hooks/ownWords.ts`), not in the store that requests are made from. `own-thread.mjs` checks that nothing sends them.

## After the max review (December 26)

Changed from what the steps above say:

- Only a profile that is a 404 to others counts as hidden: the firm words in the popup, the notification, `hiddenSince` and so the site's red box. A profile that loads but lists nothing gets 0.0.6.5's careful sentence, because moderators may have removed all that was on it.
- With nobody signed in to Reddit, `own-page` answers `unknown` and `own-words` gives nothing.
- The notification's click opens the account it was about.

Found by the review and fixed for 0.0.6.7, on the extension's branch `fixes-0.0.6.7` (it starts from 0.0.6.6's `own-page-and-shadowban`, which stays as it is until 0.0.6.6 is published):

- "View on reveddit" in History opens the thread at the comment. A comment whose post isn't known has no such link.
- Followed items' notification and popup row open History at the first new one. Their page links there too, in place of the dead `/info` page.
- One's own page at `/y/<name>` clears the icon's count of what it shows. It no longer adds what no check has recorded yet, so a removal seen there first is still told.
- After an outage that comes back, the popup says again that Reddit or the connection may be down.
- Each hidden account has a record of its own. An earlier version's record is still read.
- One's own words keep their line breaks and code. Up to 40,000 characters are kept, not 10,000. This is for words saved from then on.
- A problem report's copy of the log goes at the first check after five minutes.
- An old pinned post no longer makes an old removal by Reddit sound like news.
- The hidden-account notification is in the notification log.
- With the collapse check paused from afar, `own: true` marks nothing as collapsed.

Left as it is: "Noticed on" shows the day of the update for accounts that were hidden before it, because nothing earlier was kept.

Open for the owner, on the picks page (round 6):

- `r6-coll`: "Found collapsed for others" on one's own page (A), or the same label with an explanation (B). It's the site's part alone, in `RemovedBy.tsx`.
- `empty6`: whether removals should be told while a profile is empty. Today they wait until something of the person's shows again, as before 0.0.6.6.

## Later

- **Suspended accounts.** From outside they look like shadowbanned ones, and the extension can't tell them apart yet. Until then a suspended person gets the shadowban box, which says "most likely". The login check's answer should say `is_suspended`: confirm that with a real answer first. Then no box, popup text or notification for them.
- **Replies whose parent was removed.** The owner's idea. The extension would need new requests to Reddit, so it gets its own plan.

## Going live

The site's part can go live before or after the extension's. It does nothing until 0.0.6.6 answers. The texts are written as if 0.0.6.6 were out, whichever goes first (the owner's decision, so that nothing has to be changed later).

The date on `/about/extension-privacy` is set. Paste STORE_PRIVACY.txt's "Host permissions" into the stores' forms.
