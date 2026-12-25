# Checks and mockup for the new look

For this branch only. Delete this folder before the branch is merged.

## Run it

Nothing here reaches Reddit or reveddit.com: every answer is invented (`data.mjs`), every other request is refused.

```sh
yarn install
node_modules/.bin/vite build --outDir /tmp/look/site/dist --logLevel warn
mkdir -p /tmp/look/site && ln -sfn "$PWD/src" /tmp/look/site/src
cd site-look && npm install && npx playwright install chromium webkit
export SITE_AUDIT_ROOT=/tmp/look
node look.mjs jobs/jobs-user.mjs /tmp/look/shots          # pictures and page errors
node widths.mjs chromium "/y/sample_reader/" dark running # 320 to 1720 px: what sticks out or is too small
node keys.mjs /y/sample_reader/ 36                        # what Tab reaches
```

Also: `node_modules/.bin/vitest run` (277 tests), `node_modules/.bin/tsc --noEmit -p .` (should end with no errors), `yarn lint` (no errors).

Test accounts: `sample_reader` (one's own page), `potting_shed_test`, `quiet_account_test` (empty), `long_history_test`, `suspended_test`, `gone_account_test`, `never_made_test`. Thread `1zz2s` in r/examplegarden. r/examplelogs has a public log. r/privatetest, r/bannedtest, r/quarantinedtest, r/nosuchsubtest can't be shown. Visitor options: `ext` running, none or not-running; `theme`; `browser`; `slow`; `bridge` for refusals; `apikey`.

## The spec

`mock/index.html` is the decided design; open it with these flags and `page=user|thread|home|faq|changed|cases|lines|copy|settings|history|loading`, `state=load|fail|more|hidden|fresh|tab|nobody|suspended|gone|nolog|wrong`. `PICKED` in `lib.mjs` holds the picked flags; add `&hid=b&foot=b&line=a&par=a`. `mock/m-*.png` are pictures of it (L laptop, P phone).

## Finished

Colors, header, strip, footer, dialogs, settings, filters (laptop row, phone sheet), cards, the user page with every empty state, the page for a wrong address, look-up pages, loading and failed states, `src/index.html`, the picture for shared links. The user page is checked at 320 to 1720 px, by keyboard, in Chromium and WebKit, in both themes.

## Still to build

These say "not built yet" in the code:

1. **Thread:** `src/pages/thread/index.tsx`, `src/components/thread/*`, `src/components/common/PostMedia.tsx`, the "REPLACE" block in `src/data_processing/RestoreComment.tsx`, `src/sass/thread.sass`.
2. **Home, F.A.Q., about:** `src/pages/about/**` except `random/`, `NewsCarousel.tsx`, `Misc.tsx`, `modals/Misc.tsx`, their styles. The F.A.Q. needs a good search with highlighting, because the answers are folded.
3. **Subreddit, history, info, search:** `src/pages/subreddit/**` except `sticky/`, `src/pages/info/index.tsx`, `common/{Preview,Notice,SubscribersCount}.tsx`, `filters/{UpvoteRemovalRateHistory,urr-help}.tsx`.

The site before this branch is commit 4089d1c; read the old files with `git show 4089d1c:src/...`.

Then: delete old style files nothing imports, and check every page as the user page was, also with `/api/info` refused, because Reddit refuses it since October 24.

## Must stay for the extension

`.main`; on user and info pages `#numItemsLoaded` with `data-numitemsloaded`; `.post` with `id="t3_..."` and `.post-links`; `.comment-body-and-links` inside the element with `id="t1_..."`, holding `.comment-links` and `.comment-body`; `data-created_utc`.

## Notes for building

**Thread**
- A missing or private thread: the extension's 404 or 403 is dropped and the page gets "Could not connect to Reddit", so `loadProblem.reason` stays empty. The only trace is `getTransportStatus('bridge')`, "refused (404)", which a later request can overwrite.
- `listing.ts:142` also searches `link_title`. Archived comments carry it, so words from the post's title would match them all. Threads need that left out.
- Context and Parent: `insertParent` asks `/api/info`, which Reddit refuses. Handle the click in the page only when the parent is loaded, otherwise let the link load.
- A linked comment that is gone: `params.commentID && !loading && !itemsLookup[params.commentID]`.
- A folded comment is one line with a real button. Its body stays in the page, hidden, for the extension. Pinned comments start folded, as before.
- A comment without words: label, "Its words and author are not public", then Restore, and More at the right end.
- Links: Context, Hide replies, Only this author, As it was then, Save this link, Open on Reddit, Message the mods, Parent, Permalink, help. Only "Save this link" copies the address.
- Restore says "Looking for its words", then "No copy found so far, n users left", then "No copy found". It keeps its name, what it does and its help text.
- The test data has no pinned, OP or moderator comments, pictures, 18+ posts, or deep or private threads. Add them.

**Home, F.A.Q., about**
- The F.A.Q. has 20 answers. Keep each in a native `<details>`, so the browser's own search still finds text. The page's search marks words in questions and answers, "Clear" restores what was open, and a `#id` link clears a search that hides its answer.
- `faq.tsx`: `MessageMods` takes `children` now, so `innerText="pre-filled message"` is ignored. `removed-views.png` has no alt text. The two shadowban links are swapped (lines 359 and 365).
- `/about` redirects to `/` and probably drops `#say`, so link to `/#say`.
- `layout/dialogs.tsx` imports `SocialLinks` from `Misc.tsx`. `.video` is styled only in the old `common.sass`, and the news dialogs need it.
- An extension older than 0.0.5.21 can't connect: show the "out of date" words from `Problem.tsx`, never "is running".
- Quotes in the short view: `eq7b6sh`, `kymz2nw` (first paragraph), `f3ul663`; spare `ji5xkp6`. Names and subreddits in them are links.
- Type errors to fix: `AddOns.tsx:44` (`path=`, not `url=`), `faq.tsx:766` (`created_utc` is a number), `about/index.tsx:473` (`media.content` takes no argument).
- Write "subreddit", never "community".
