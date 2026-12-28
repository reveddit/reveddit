import React from 'react'

interface Props {
  isLoading: boolean
  children: React.ReactNode
}

interface Place {
  element: Element
  top: number
}

// A jump (jumpToHash) leaves a little less than this above the comment
const GAP = 12

const getTop = (element: Element) => element.getBoundingClientRect().top

// Where a link led to a comment too near the end of the page to get to the top
const getLinkedAtEnd = () => {
  const { scrollHeight, clientHeight } = document.documentElement
  const isAtEnd = scrollHeight - clientHeight - window.scrollY < 2
  const linked = document.getElementById(window.location.hash.slice(1))
  return isAtEnd && linked && getTop(linked) >= 0 ? linked : null
}

// Among the comments, their first lines from the top of the window on
const getCommentHeads = () => {
  const list = document.querySelector('.threadComments')
  return list && getTop(list) < GAP
    ? [...list.querySelectorAll('.comment > .meta')].filter(
        head => getTop(head) >= 0
      )
    : []
}

// The first thing that starts in the window, or else what goes on in it from
// above, like a long paragraph
const getFirstInWindow = (parent: Element): Element => {
  const first = [...parent.children].find(
    child => child.getBoundingClientRect().bottom > GAP
  )
  return !first ? parent : getTop(first) < 0 ? getFirstInWindow(first) : first
}

// What to hold on to. The others are for when the first is gone afterwards.
const getPlaces = (): Place[] => {
  const linked = getLinkedAtEnd()
  const heads = getCommentHeads()
  const elements = linked
    ? [linked]
    : heads.length
      ? heads
      : [getFirstInWindow(document.querySelector('main'))]
  return elements.map(element => ({ element, top: getTop(element) }))
}

// What someone reads stays where it is in the window when more comes in above
// it. Safari doesn't see to that itself, and other browsers may hold on to the
// end of a comment that gets its words. Only a class can look at the page right
// before it changes.
class KeepPlace extends React.Component<Props> {
  declare props: Props

  getSnapshotBeforeUpdate({ isLoading }: Props): Place[] {
    return isLoading && window.scrollY > 0 ? getPlaces() : []
  }

  componentDidUpdate(_props: Props, _state: unknown, places: Place[]) {
    const place = places.find(({ element }) => element.isConnected)
    if (place) {
      window.scrollBy(0, getTop(place.element) - place.top)
    }
  }

  render() {
    return this.props.children
  }
}

export default KeepPlace
