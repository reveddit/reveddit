# Reveddit

[www.reveddit.com](https://www.reveddit.com) shows what was removed on Reddit.

When a moderator removes your comment, Reddit doesn't tell you. It keeps showing you the comment as if nothing happened, but other people can't read it.

## How to use it

Install [Reveddit Real-Time](https://github.com/reveddit/real-time-extension), a free extension for [Chrome](https://chrome.google.com/webstore/detail/reveddit-real-time/ickfhlplfbipnfahjbeongebnmojbnhm), [Edge](https://microsoftedge.microsoft.com/addons/detail/reveddit-realtime/cchkadjmggcjoldlfmccdindjgadjgbj) and [Firefox](https://addons.mozilla.org/en-US/firefox/addon/reveddit-real-time/). It watches your account and tells you when a comment or post of yours is removed.

The website needs the extension too, because Reddit blocks the site's own requests. With the extension, change `reddit` to `reveddit` in the address of a page on Reddit to open that page on Reveddit:

- **Your user page** marks the removals that the extension found.
- **A thread** shows where comments were removed.
- **A subreddit** lists what its moderators removed, if they made their log public.

The [F.A.Q.](https://www.reveddit.com/about/faq/) has more.

## Development

The site is written in [React](https://react.dev/) and TypeScript. To run it, you need Node 22:

```bash
git clone https://github.com/reveddit/reveddit.git && cd reveddit
corepack enable
yarn install
yarn start
```

Then open http://localhost:8080. `yarn start` first stops any other program that uses port 8080.

On localhost, two things are different:

- The site can't reach the extension from the stores. Make a [development build](https://github.com/reveddit/real-time-extension#dev-manual-development-build) of the extension and load that one.
- The site looks for its server on port 5000. The server's code isn't public, so subreddit pages and "Look for a copy" don't work.

`yarn test` runs the unit tests, `yarn lint` checks the code, and `yarn build` builds the site into `dist/`. The tests in [site-look](site-look/README.md) open the built site in a browser, with made-up answers from Reddit. GitHub runs the main one, `check.mjs`, on every pull request.

## Contributing

Pull requests are welcome. If you plan a big change, open an issue first.

Questions and bug reports go in [GitHub issues](https://github.com/reveddit/reveddit/issues). The extension has [its own](https://github.com/reveddit/real-time-extension/issues).

## Credits

Reveddit is built on the code of [removeddit](https://github.com/JubbeArt/removeddit) by Jesper Wrang. The lists of a subreddit's most upvoted removed comments and posts were made with [ragger](https://github.com/reveddit/ragger), from Jason Baumgartner's [Pushshift](https://github.com/pushshift/api) archive, which is no longer open to the public.
