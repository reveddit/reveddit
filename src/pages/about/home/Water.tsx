import React from 'react'

// One comment, above and under water: how its author sees it, and how
// everyone else does. What is put in it stands on the waterline
export const Water = ({ children }: { children?: React.ReactNode }) => (
  <div className="water">
    <div className="sky" role="img" aria-label="You see your comment as usual.">
      <p className="caption">What you see</p>
      <div className="example">
        <div className="head">
          <span className="face" />
          <b>you</b> 2 hours ago
        </div>
        Here is the source, page 4 of the report.
        <div className="foot">
          <span>1 point</span>
          <span>Reply</span>
          <span>Share</span>
        </div>
      </div>
    </div>
    <div className="sea">
      <svg
        className="wave"
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 16C100 2 200 2 300 14S500 28 600 14 800 2 900 14 1100 28 1200 12V28H0Z" />
      </svg>
      <div
        role="img"
        aria-label="Everyone else sees that a moderator removed it."
      >
        <p className="caption">What everyone else sees</p>
        <div className="example gone">
          <div className="head">
            <span className="face" />
            <b>[deleted]</b> 2 hours ago
          </div>
          <strong>Comment removed by moderator</strong>
        </div>
      </div>
      {children}
    </div>
  </div>
)

export default Water
