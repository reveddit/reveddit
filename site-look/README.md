# Checks and mockup for the new look

The website's CI runs `check.mjs` on every PR and push (`.github/workflows/ci.yml`), so `check.mjs`, `harness.mjs`, `data.mjs`, `threads.mjs`, `package.json` and `yarn.lock` have to stay. The rest was for the new look's branch. What is left to do is in HANDOVER.md, and the plan for the extension's 0.0.6.6 in PLAN-6.6.md.

## Run it

Nothing here reaches Reddit or reveddit.com: every answer is invented (`data.mjs`, `threads.mjs`), every other request is refused.

```sh
yarn install
mkdir -p dist/x-files /tmp/look/site        # without dist/x-files the build ends with an error
node_modules/.bin/vite build --outDir /tmp/look/site/dist --logLevel warn
ln -sfn "$PWD/src" /tmp/look/site/src
cd site-look && yarn install && yarn playwright install chromium webkit
export SITE_AUDIT_ROOT=/tmp/look
```

Then, in this folder:

- `node check.mjs ..` tries the build in `../dist`, step by step. With a second build, another checkout's folder or a Netlify address, it also compares the two.
- `node sweep.mjs chromium` opens all 66 pages, laptop and phone, 320 to 1720 px, and lists script errors, what sticks out, faint text, wrong headings and titles. Second argument: only pages whose name matches (`'^[ut]-'` user and thread, `'^[sp]-'` the others; run both halves side by side). Third: the extension, `running`, `none` or `not-running`. It measures boxes, not the wider tap areas around them, so it calls some flairs and titles small.
- Firefox: `FIREFOX=/path/to/firefox-bin node sweep.mjs firefox` drives Firefox as Mozilla ships it (162 worked). It opens one window at a time, so set `WORKERS=1` and run a process for each of `'^u-'`, `'^t-'`, `'^s-'` and `'^p-'`. What it says "sticks out" with no text is inside a closed fold. Playwright's `fill`, `tap` and `goBack` don't work there: click, type and use `history.back()`.
- `node axe.mjs` runs axe on 76 states in both themes.
- `node own-page.mjs chromium` opens one's own page, someone else's and a hidden account, with a key, the extension or both, and says what isn't right. Also in `firefox` and `webkit`.
- `node own-thread.mjs chromium` opens a thread with one's own removed comments, read in each way there is, and checks that their words show and go nowhere. Also in `firefox` and `webkit`.
- `node look.mjs jobs/jobs-user.mjs /tmp/look/shots` takes pictures.
- `node thread-use.mjs chromium` uses a thread like a person: links, filters, "Look for a copy". With `two` as second argument, the menus.
- `node widths.mjs chromium "/y/sample_reader/" dark running`, `node keys.mjs /y/sample_reader/ 36` (what Tab reaches), `node contrast.mjs`, `node forced.mjs` (Windows high contrast), `node addresses.mjs` (short and look-up addresses), `node gone.mjs refused` (missing threads).

Also `node_modules/.bin/vitest run` (398 tests), `node_modules/.bin/tsc --noEmit -p .` (no errors), `node_modules/.bin/eslint src` (no errors, 32 warnings). Run prettier only on files you change.

Test accounts: `sample_reader` (one's own page), `potting_shed_test`, `quiet_account_test` (hidden), `long_history_test`, `suspended_test`, `gone_account_test`, `never_made_test`, `only_comments_test`. Threads: `1zz2s` in r/examplegarden, `1znames` in r/examplelogs (every kind of name), and 1zpics, 1zadult, 1zlink, 1zgone, 1ztitle, 1zwords, 1zdel, 1zdeep, 1zbig, 1zempty, 1zghost, 1zone, 1zall, 1zevil, 1zmod. Subreddits: r/examplelogs has a public log; emptylogtest, adultlogtest, closedlogtest, gonelogtest, privatetest, bannedtest, quarantinedtest, nosuchsubtest, nohistorytest. Visitor options are at the top of `harness.mjs`: `ext`, `theme`, `size`, `apikey`, `info`, `wayback`, `slow`, `users`, `bridge` and more.

## The spec

`mock/index.html` is the decided design; open it with `page=user|thread|home|faq|changed|cases|lines|copy|settings|history|loading`, `state=load|fail|more|hidden|fresh|tab|nobody|suspended|gone|nolog|wrong`. `PICKED` in `lib.mjs` holds the picked flags; add `&hid=b&foot=b&line=a&par=a`. `mock/m-*.png` are pictures of it (L laptop, P phone).

The site before this branch is commit 4089d1c; read the old files with `git show 4089d1c:src/...`.

## Must stay for the extension

`.main`; on user and info pages an element `#numItemsLoaded` with `data-numitemsloaded` of 1 or more together with the items; `.post:not(.deleted)` with `id="t3_..."` and `.post-links`; `.comment-body-and-links`, whose parent has `id="t1_..."` (and the class `deleted` when deleted), holding `.comment-links` and `.comment-body`; `data-created_utc`; the classes `comment`, `post`, `removed`, `locked`, `deleted` on the element with the id.

Addresses that must keep working: `/user/NAME?all=true`, `/user/NAME`, `/r/`, `/info?id=...&removal_status=all`, `/update-help`, `/extension-news.json`, `/add-ons/real-time/`, `/about/reddit-login/`, `/about/faq/`, `/about/extension-privacy/`, `/add-ons/direct/`, `/#welcome`, `/faq`.

`/images/*` is cached for a year: a changed picture needs a new file name.
