import React from 'react'

// Whose page it is, what was found there, and what can be done about it
export const Headline = ({
  who = '',
  facts = [],
  beside = null,
  side = null,
  children = null,
}: {
  who?: React.ReactNode
  facts?: React.ReactNode[]
  // on the headline's line
  beside?: React.ReactNode
  // at the other end of it
  side?: React.ReactNode
  children?: React.ReactNode
}) => {
  const known = facts.filter(Boolean)
  return (
    <div className={`headline ${children ? '' : 'only-name'}`}>
      <div className="say">
        {who && (
          <p className="whose">
            <b>{who}</b>
            {known.map((fact, i) => (
              <span key={i}>{fact}</span>
            ))}
          </p>
        )}
        {children && (
          <div className="found">
            <h1>{children}</h1>
            {beside}
          </div>
        )}
      </div>
      {side && <div className="side">{side}</div>}
    </div>
  )
}

export default Headline
