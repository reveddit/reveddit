# Handover

Finish the new look of reveddit.com on this branch. Commit and push only here. Nothing may go live (no merge to master, no deploy) until the owner says it is complete. Commit messages: one title line, no AI attribution.

Start with README.md in this folder. The user page is finished and checked. Still to build: the thread page; home, F.A.Q. and about pages; subreddit, history, info and search pages. They can be built in parallel. Then delete unused old styles, run all tests, tsc and lint, and look at every page at 320 to 1720 px, in both themes, with and without the extension, and with `/api/info` refused.

## A design for site-wide shadowbans

Asked for, not drawn yet. The extension already notices one on the person's own account at every check: it reads their profile as a logged-out visitor, and if it is missing, or empty while the signed-in view has items, its popup says "Your profile appears empty to logged-out users, possibly a shadowban". A suspension looks the same. The site alone can't know it, and Reddit gives the same answer for deleted and shadowbanned accounts of others.

Draw two versions of one's own page (a red box above the list, or in place of it), the extension's popup, and a one-time notification. The extension's next version would have to tell the site, with no extra requests. Mockups first, build nothing until one is picked.

## Picks

Artifact 6df94435-4518-423d-86f9-64087dfb0d02, collections `picks`, `audit`, `answers`. Never change the entries there. Unanswered: seven help texts (`audit` t3-restore, t3-preserve, t3-what, t3-shadow, t3-words, t3-unknown, t3-limits: yes means the new text in `mock/help-texts.js`, otherwise today's stays) and two questions (`answers` marks3, edge3). Read them again before finishing.

## Rules

Mockups before anything new. Red only for removals. No em-dashes, plain words, "subreddit" and not "community". No added requests to Reddit, except the button that looks for replies under removed comments. Nothing dropped silently. Never open reddit.com.

## Still owed in the final reply

- Shadowbans: the extension can tell for one's own account, the site alone can't.
- "marks": the extension's next version would hand the site three things it already knows: one's own removed words, which comments are collapsed for others, and that the page is one's own.
- The two swapped shadowban links are in the F.A.Q. under "What is a shadowban?".
- Edge installs from Chrome's store only after "Allow extensions from other stores" is switched on.
- What long-time users will notice: locked, approved and author-deleted items only under "Show all"; the karma graph only on history pages; no thumbnails; plainer sort names; pages Reddit's October change took away say so; home loses the large article picture, "Site usage" and the Donate text.
