import React, { useId } from 'react'
import { Link } from 'react-router-dom'
import { Icon, SHAPES } from 'components/ui/Icon'
import { AppIcon } from 'components/ui/Logo'
import { HelpButton } from 'components/ui/Modals'

export const FULL_STORY_PATH = '/about/reddit-change/'

const Box = ({ x, y, width, height, isMain = false }) => (
  <rect
    x={x}
    y={y}
    width={width}
    height={height}
    rx="10"
    fill="var(--bg-surface)"
    stroke={isMain ? 'var(--link)' : 'var(--border-strong)'}
    strokeWidth={isMain ? 1.8 : 1}
  />
)

// The ways between Reddit, the browser, the person and this site
export const Ways = () => {
  const arrow = useId() + 'arrow'
  const arrowEnd = `url(#${arrow})`
  return (
    <svg
      className="ways"
      viewBox="0 0 360 204"
      role="img"
      aria-label="Reddit answers your browser. There, the extension first tells you what was removed, and second makes this site work again. The direct way from Reddit to this site is blocked."
    >
      <defs>
        <marker
          id={arrow}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto"
        >
          <path d="M0 .8 9 5 0 9.2Z" fill="var(--link)" />
        </marker>
      </defs>
      <path
        d="M28 56V176Q28 188 40 188H293Q305 188 305 176V160"
        fill="none"
        stroke="var(--text-muted)"
        strokeWidth="2"
        strokeDasharray="3 6"
        strokeLinecap="round"
      />
      <g fill="none" stroke="var(--link)" strokeWidth="2.6">
        <path d="M88 31H120" markerEnd={arrowEnd} />
        <path d="M177 58V96" markerEnd={arrowEnd} />
        <path d="M305 58V96" markerEnd={arrowEnd} />
      </g>
      <Box x={1} y={8} width={84} height={46} />
      <Box x={128} y={5} width={231} height={52} isMain />
      <Box x={105} y={101} width={146} height={56} />
      <Box x={260} y={101} width={99} height={56} />
      <circle
        cx="28"
        cy="122"
        r="12.5"
        fill="var(--bg-card)"
        stroke="var(--warn-text)"
        strokeWidth="2"
      />
      <path
        d="M23.5 117.5l9 9M32.5 117.5l-9 9"
        fill="none"
        stroke="var(--warn-text)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="13.5"
        fontWeight="600"
        fill="var(--text-primary)"
      >
        <text x="43" y="36" textAnchor="middle">
          Reddit
        </text>
        <text x="176" y="28">
          Your browser,
        </text>
        <text x="176" y="45">
          with the extension
        </text>
        <text x="146" y="125">
          Tells you what
        </text>
        <text x="146" y="142">
          was removed
        </text>
        <text x="309.5" y="125" textAnchor="middle">
          Makes this
        </text>
        <text x="309.5" y="142" textAnchor="middle">
          site work
        </text>
        <text
          x="45"
          y="126"
          fontSize="12.5"
          fontWeight="500"
          fill="var(--text-secondary)"
        >
          Blocked
        </text>
      </g>
      <g transform="translate(139 16)">
        <AppIcon size={30} />
      </g>
      <g
        transform="translate(116 118) scale(.92)"
        fill="none"
        stroke="var(--link)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {SHAPES.bell}
      </g>
    </svg>
  )
}

// What to know before installing something that uses one's Reddit login
export const WhyText = () => (
  <>
    <Ways />
    <p>
      The extension watches your account from your own browser and tells you
      when something is removed. It doesn't need this site for that.
    </p>
    <p className="aside">
      This site needs the extension, because Reddit blocks the site's own
      requests.
    </p>
    <p className="aside">
      Your login stays in your browser. Free, and its code is public.{' '}
      <Link to={FULL_STORY_PATH}>The full story</Link>
    </p>
  </>
)

export const WHY_TITLE = 'Why an extension?'

export const WhyExtension = () => (
  <>
    <h2>{WHY_TITLE}</h2>
    <WhyText />
  </>
)

// Beside the button that adds it, where the line above the header isn't shown
export const WhyButton = () => (
  <HelpButton title={WHY_TITLE} content={<WhyText />}>
    {WHY_TITLE}
  </HelpButton>
)

// The same, for whoever has it
export const RunningExtension = () => (
  <>
    <p className="running">
      <Icon name="check" small />
      Reveddit Real-Time is running
    </p>
    <p>It watches your account, and this site reads Reddit through it.</p>
    <WhyExtension />
  </>
)

export default WhyExtension
