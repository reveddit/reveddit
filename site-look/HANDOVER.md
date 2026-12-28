# Handover

The new look of reveddit.com. The owner had it put live on December 25, 2026, by a merge into master. Later work: on a branch, and into master only when the owner says so. Commit messages: one title line, no AI attribution.

Start with README.md in this folder.

## Where it stands

Every page is built, every finding of the two reviews is fixed and was tried out one by one, and every pick is built.

Checked, with invented data and no request to Reddit:

- 398 tests, no type errors, no lint errors.
- Chromium: `sweep.mjs` on all 66 pages, laptop and phone, 320 to 1720 px, both themes, with the extension running, missing and off; `axe.mjs` on 76 states; `keys.mjs`; `forced.mjs`; `addresses.mjs`; `gone.mjs`; `thread-use.mjs`; `own-page.mjs` and `own-thread.mjs`, also in Firefox and WebKit; every kind of page with a working and a refused API key, and with `info: 'ok'`.
- Firefox 162: the same sweep with the extension running, the reviewers' findings, the dialogs, right-to-left text and tables.
- WebKit 26.6: the same sweep with the extension running, missing and off, the reviewers' findings, the dialogs, right-to-left text and tables.

What the checks still list, and why it stays:

- axe, `link-in-text-block`: names of subreddits on cards differ from the text by color alone. Links inside text are underlined (r5-links b).
- axe, `label-content-name-mismatch`: the demo's button says "1 minute 20" to a screen reader and shows "1:20".
- `thread-use.mjs`, "help": looks for a button that a laptop doesn't show. The help itself opens ("label", "what happened").

Not checked by anyone yet: Edge, a real phone or iPad, a screen reader, Reddit's real answers.

Left as they are, on purpose: the age and karma of an account only beside names with a role on user pages, `tags=mod` links, 18+ posts without a mark (as on today's site), and what cards no longer show (thumbnails, the fold, who wrote the post above a comment).

One's own page is right only with the extension's 0.0.6.6 (PLAN-6.6.md, built on its branch `own-page-and-shadowban`, not released). With an older one, a moderator sees marks on someone else's page and the site takes it for their own, and with an API key too, one's own page counts only posts.

## Then

- Delete the rest of this folder last, and only when the owner says so. Move PLAN-6.6.md first. What CI uses stays: check.mjs, harness.mjs, data.mjs, threads.mjs, package.json and yarn.lock.

## Picks

Artifact 6df94435-4518-423d-86f9-64087dfb0d02, collections `picks`, `audit`, `answers`. Never change the entries there. Read them again before finishing. Everything is built, and nothing is open.

Three links of the old F.A.Q. went with the passages they were in, and stay out (the owner's decision): r/pushshift `jplcs1`, `/pgzf7g` and `/qgajxq`. All its other links to Reddit are still there, and must stay: the owner collected them by hand.

An open answer in the F.A.Q. has only the link icon, on the line of its question, which says "Copied" beside itself for a moment (both asked in the chat; the mock still has the words, at the end).

A click on "Look for replies under removed comments" shows everything that is harder to see, with nothing left to unfold, and a label names both the parent and the post when both are gone (asked in the chat). A parent that only its author deleted is said beside a removed post, not listed by itself.

"What people say" on the home page (asked in the chat): names at the bottom of each box, with an arrow to the comment on Reddit. The long list has a card of its own, with only who, where, when, "See it in context" and "Open on Reddit". It no longer puts the quotes' accounts into the store, so a list stays loaded when someone goes home and back.

Built from the last ones: r5-links b, t3-restore ("Look for a copy" asks the Internet Archive alone, because nothing shows that profiles still list older removed comments), t3-preserve, t3-what, t3-words, t3-unknown, t3-limits, t4-deleted and t3-shadow (their second tries, t3-shadow by a yes in the chat), marks3 (all three) and edge3 (Edge's own store everywhere; the Linker isn't in it, so Edge gets that from Chrome's).

## Rules

Mockups before anything new: ask before changing how something looks. Red only for removals, and removals always red. No em-dashes, plain words, "subreddit" and not "community". Explain Reddit, don't villainize it. No added requests to Reddit, except the button that looks for replies under removed comments. One list, one order. No notes on one's own page, one line on others'. Nothing dropped silently. Never open reddit.com. "Awaiting moderator approval" only where Reddit says so.

## Told the owner already

- The extension can tell a shadowban for one's own account, the site alone can't.
- "marks": 0.0.6.6 hands the site three things it already knows, without new requests: one's own removed words, which comments are collapsed for others, and that the page is one's own. They stay in the browser.
- The two swapped shadowban links were in the F.A.Q. under "What is a shadowban?". They are fixed.
- Edge installs from Chrome's store only after "Allow extensions from other stores" is switched on.
- What long-time users will notice. Lists: locked, approved and author-deleted items only under "Show all" or by name; the karma graph only on history pages; no thumbnails; plainer sort names. Home: no large article picture, "Site usage" or Donate text; News shows 3 of 25. F.A.Q.: answers folded, 20 instead of 24, old addresses work. Threads: new names for links; only "Copy link" copies, and "Save this link" is gone; on phones, matches deeper than four levels show. Pages that Reddit's October change took away say so.
- What was not checked (above).
