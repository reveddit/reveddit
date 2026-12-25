# Plan for the extension's 0.0.6.6

A plan only. Nothing of it is built. It covers both repositories: `reveddit/real-time-extension` (its master is already numbered 0.0.6.6 and not released) and this branch. Move this file before the `site-look` folder is deleted.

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
- **Suspended accounts.** They look the same from outside, and Reddit tells people about a suspension itself. The login check's answer should say `is_suspended`. Confirm that with a real answer first. Then: no shadowban box, popup text or notification for them.
- **One's own items.** The bridge answers 404 for one's own missing profile. Add a flag to the request, sent only for "Show my items", that serves them anyway. Without the flag it stays a 404, so the live site doesn't change.

Site: the box from r4-ban a in place of the list, with the date, "Appeal to Reddit", "Show my N items" and the F.A.Q. link. N is known only once the list is read. Either read it along with the box, or say "Show my items".

Extension: the popup's text and two buttons, and one notification, once per shadowban, after two checks in a row found it. A click opens one's page on reveddit. Suggestion: the two checks at least 10 minutes apart, because checks can run every minute and two could hit the same hiccup.

## Step 4: only if the owner says yes to `marks3`

- One's own removed words next to `[removed]`, in fields of their own, so that older versions of the site don't show them by accident.
- A flag on comments that others see collapsed.

The third part of `marks3`, that the page is one's own, is step 1. Steps 2 and 3 can't work without it.

## Not in it

Watching for replies whose parent was removed. The owner brought it up, but it needs new requests to Reddit, so it gets its own plan.

## Order

1. Extension, step 1, with tests for both ways to reach it, private windows, and a changed login.
2. Site, steps 1 and 2. In `harness.mjs`, answer the new message and try: key and extension, key alone, extension alone, a moderator on someone else's page, a refusing extension, 0.0.6.5.
3. Extension, then site, step 3.
4. Step 4, if wanted.

The site's part can go live before or after the extension's. It does nothing until 0.0.6.6 answers.

## Needed before building

- The owner's yes to this plan, and to changing the extension's repository.
- An answer to `marks3`, for step 4 only.
