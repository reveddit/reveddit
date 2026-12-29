import React from 'react'

const BUBBLE =
  'M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5h-6L8 20.5V17H5.5A2.5 2.5 0 0 1 3 14.5v-8A2.5 2.5 0 0 1 5.5 4Z'

// Drawn on 24 by 24, in the color of the text beside them (.icon in base.sass).
// kind, subreddit and happened were drawn for this site: a post with a comment
// on it, the r/ in front of a name, and a comment going under water like the r
// in the site's name.
export const SHAPES = {
  bell: (
    <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10ZM10 20a2.2 2.2 0 0 0 4 0" />
  ),
  bubble: <path d={BUBBLE} />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  close: <path d="M18 6 6 18M6 6l12 12" />,
  // a comment, crossed out
  cross: <path d={`${BUBBLE}M9.5 8l5 5M14.5 8l-5 5`} />,
  down: <path d="m6 9 6 6 6-6" />,
  filter: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  // over all of the window
  fullscreen: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.18V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 7.18 19.73l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.17 14H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.17V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.18l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.83 10H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
  graph: <path d="m3 17 4-6 3 4 4.5-10L18 18l3-6" />,
  happened: (
    <>
      <path d="M4 9.8V6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v3.8" />
      <path d="M2 12c1.7-1.6 3.3-1.6 5 0s3.3 1.6 5 0 3.3-1.6 5 0 3.3 1.6 5 0" />
      <path
        d="M4 15v.5A2.5 2.5 0 0 0 6.5 18H8v3l3.6-3h5.9a2.5 2.5 0 0 0 2.5-2.5V15"
        opacity=".6"
      />
    </>
  ),
  // a closed eyelid: still there, only harder to see
  harder: (
    <path d="M3 10c2.3 3.7 5.3 5.5 9 5.5s6.7-1.8 9-5.5M6.3 14 4.3 16.7M12 15.5v3.2M17.7 14l2 2.7" />
  ),
  // an eye, crossed out
  hidden: (
    <>
      <path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6ZM4.5 20 19.5 4" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2M12 7.8v.1" />
    </>
  ),
  kind: (
    <>
      <path d="M7.5 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2.5M7 7.3h5" />
      <path d="M13 11h6.5a1.8 1.8 0 0 1 1.8 1.8v4.4a1.8 1.8 0 0 1-1.8 1.8H17l-3.2 2.5V19H13a1.8 1.8 0 0 1-1.8-1.8v-4.4A1.8 1.8 0 0 1 13 11Z" />
    </>
  ),
  label: (
    <>
      <path d="M3.5 5v6.7a2 2 0 0 0 .6 1.4l7.3 7.3a2 2 0 0 0 2.8 0l6.2-6.2a2 2 0 0 0 0-2.8L13.1 4.1a2 2 0 0 0-1.4-.6H5A1.5 1.5 0 0 0 3.5 5Z" />
      <path d="M8 8v.1" />
    </>
  ),
  left: <path d="m15 6-6 6 6 6" />,
  link: (
    <>
      <path d="M10 14a4.5 4.5 0 0 0 6.6.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
      <path d="M14 10a4.5 4.5 0 0 0-6.6-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />,
  // to another site
  out: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  pin: <path d="M9 3.5h6l-.7 6.2 3.2 3.3v1.5h-11V13l3.2-3.3ZM12 14.5V21" />,
  play: <path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" />,
  retry: <path d="M20 12a8 8 0 1 1-2.5-5.8M20 3.5v4.2h-4.2" />,
  right: <path d="m9 6 6 6-6 6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </>
  ),
  shield: (
    <path d="M12 3 4.5 5.8v5.7c0 4.5 3 7.9 7.5 9.5 4.5-1.6 7.5-5 7.5-9.5V5.8Z" />
  ),
  shuffle: (
    <path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.6 0 2.9-1.3 4-3M13.5 10c1.1-1.7 2.4-3 4-3H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" />
  ),
  sort: (
    <path d="M7 4.5v15M3.5 16 7 19.5l3.5-3.5M13 6.5h8M13 12h5.5M13 17.5h3" />
  ),
  subreddit: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7.6 9.7v5.6M7.6 12.3c.4-1.7 1.5-2.6 3.3-2.5M16.3 7.5l-3.4 9.3" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  up: <path d="m6 15 6-6 6 6" />,
  update: <path d="M12 19V6M6 11.5 12 5.5l6 6" />,
  vote: <path d="M12 3.5 4 12.5h4.5v7.5h7v-7.5H20Z" />,
  warn: (
    <>
      <path d="M12 3.8 2.8 19.5h18.4Z" />
      <path d="M12 10v4.2M12 17v.1" />
    </>
  ),
  zoomin: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8M11 8v6M8 11h6" />
    </>
  ),
  zoomout: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8M8 11h6" />
    </>
  ),
}

export type IconName = keyof typeof SHAPES

// Always beside words, or in a button that has a label of its own, so a screen
// reader skips it
export const Icon = ({
  name,
  small = false,
  className = '',
}: {
  name: IconName
  small?: boolean
  className?: string
}) => (
  <svg
    className={`icon ${small ? 'small' : ''} ${className}`}
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    {SHAPES[name]}
  </svg>
)

export default Icon
