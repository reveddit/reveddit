import React from 'react'

// What a page looks like once it loads, for whoever is asked to install
// something for it. Drawn, not loaded: no names or numbers of real people.

const Removed = () => (
  <span className="label removed-label">
    Removed by a moderator or a bot<span className="help">?</span>
  </span>
)

const ExampleItems = () => (
  <>
    <div className="card removed">
      <div className="top">
        <Removed />
        <span className="numbers">3 points · 2 hours ago</span>
      </div>
      <h2 className="item-title">
        <a>What do you do with green tomatoes?</a>
      </h2>
      <p className="where">
        Comment in <a>r/gardening</a>
      </p>
      <p className="words-of-item">
        Put them in a paper bag with a banana. They turn red in about a week.
      </p>
    </div>
    <div className="card">
      <h2 className="item-title">
        <a>First frost came early this year</a>
      </h2>
      <p className="where">
        Comment in <a>r/gardening</a> · 12 points · 5 hours ago
      </p>
      <p className="words-of-item">
        A bed sheet over the plants is enough for one cold night.
      </p>
    </div>
  </>
)

const ExampleThread = () => (
  <div className="reply">
    <div className="meta">
      <span className="author">green_thumb</span>
      <span className="numbers">
        <span>12 points</span>
        <span>5 hours ago</span>
      </span>
    </div>
    <p className="words-of-item">
      A bed sheet over the plants is enough for one cold night.
    </p>
    <div className="replies">
      <div className="reply removed">
        <div className="meta">
          <Removed />
          <span className="author">late_sower</span>
          <span className="numbers">
            <span>3 points</span>
            <span>2 hours ago</span>
          </span>
        </div>
        <p className="words-of-item">
          It never works here. I pick everything green and let it ripen inside.
        </p>
      </div>
    </div>
  </div>
)

export const Example = ({ isThread, not }) => (
  <section className="example" aria-label="Example">
    <p>What you see once it works (an example, not {not})</p>
    <div inert>{isThread ? <ExampleThread /> : <ExampleItems />}</div>
  </section>
)

export default Example
