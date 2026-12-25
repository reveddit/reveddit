import React from 'react'
import { useIsMobile } from 'hooks/mobile'
import { Headline } from 'components/Headline'
import { Icon, IconName } from 'components/ui/Icon'

const BARS = [
  [34, 92, 60],
  [28, 84],
  [38, 95, 72],
  [30, 66],
]

// Grey bars where the items will be
export const Bones = ({ count = BARS.length }) => (
  <div aria-hidden="true">
    {BARS.slice(0, count).map((widths, i) => (
      <div className="bones" key={i}>
        {widths.map(width => (
          <i key={width} style={{ width: `${width}%` }} />
        ))}
      </div>
    ))}
  </div>
)

export const Loading = ({
  who = '',
  filters = null,
  words = 'Loading from Reddit',
}: {
  who?: React.ReactNode
  filters?: React.ReactNode
  words?: string
}) => {
  const isMobile = useIsMobile()
  return (
    <>
      <Headline who={who}>
        <span className="loading" role="status">
          <span className="spinner" />
          {words}
        </span>
      </Headline>
      {!isMobile && filters && (
        <div className="not-yet" inert>
          {filters}
        </div>
      )}
      <Bones />
    </>
  )
}

// Loaded, but there is nothing to list: a box in place of the list says why,
// and what else can be done. A red one says that Reddit hides it.
export const EmptyBox = ({
  icon,
  title,
  who = '',
  facts = [],
  actions = null,
  more = null,
  isRed = false,
  children = null,
}: {
  icon: IconName
  title: string
  who?: React.ReactNode
  facts?: React.ReactNode[]
  actions?: React.ReactNode
  // a link under them
  more?: React.ReactNode
  isRed?: boolean
  children?: React.ReactNode
}) => (
  <>
    {who && <Headline who={who} facts={facts} />}
    <section className={`empty-box ${isRed ? 'red' : ''}`}>
      <Icon name={icon} />
      <h1>{title}</h1>
      {children}
      {actions && <div className="actions">{actions}</div>}
      {more && <p className="more">{more}</p>}
    </section>
    <div className="ghosts">
      <Bones count={2} />
    </div>
  </>
)
