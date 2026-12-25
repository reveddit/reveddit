# Handover

The new look of reveddit.com, on this branch. Commit and push only here. Nothing may go live (no merge to master, no deploy) until the owner says it is complete. Commit messages: one title line, no AI attribution.

Start with README.md in this folder.

## Where it stands

Every page is built, every finding of the two reviews is fixed and was tried out one by one, and nothing is left to build until the open picks below are answered.

Checked, with invented data and no request to Reddit:

- 359 tests, no type errors, no lint errors.
- Chromium: `sweep.mjs` on all 66 pages, laptop and phone, 320 to 1720 px, both themes, with the extension running, missing and off; `axe.mjs` on 73 states; `keys.mjs`; `forced.mjs`; `addresses.mjs`; `gone.mjs`; `thread-use.mjs`; every kind of page with a working and a refused API key, and with `info: 'ok'`.
- Firefox 162: the same sweep with the extension running, the reviewers' findings, the dialogs, right-to-left text and tables.
- WebKit: only before the last round of fixes. Its download (cdn.playwright.dev) was refused where that round was made.

What the checks still list, and why it stays:

- axe, `link-in-text-block`: links in running text differ from it by color alone, as in the mockup. An underline would change the look, so it is the owner's choice.
- axe, `label-content-name-mismatch`: the demo's button says "1 minute 20" to a screen reader and shows "1:20".
- `thread-use.mjs`, "help": looks for a button that a laptop doesn't show. The help itself opens ("label", "what happened").

Not checked by anyone yet: Edge, a real phone or iPad, a screen reader, Reddit's real answers.

Left as they are, on purpose: the age and karma of an account only beside names with a role on user pages, `tags=mod` links, 18+ posts without a mark (as on today's site), and what cards no longer show (thumbnails, the fold, who wrote the post above a comment).

Two cases the site gets wrong:

- A moderator sees marks on someone else's page for what was removed in their own subreddits, and the site takes that page for their own. It has to wait for the extension's next version.
- With an API key and the extension both, a user page is read with the key, as before this branch. The key can't see what was removed from one's own account, so one's own page counts only posts and says "someone else's comments". Reading user pages through the extension first would fix it (`getHost` in `api/reddit/index.ts`). That changes where requests go, so ask first.

## Then

- `sweep.mjs webkit`, if it can be had.
- Delete this folder last, and only when the owner says so.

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
