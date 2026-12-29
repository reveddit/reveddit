import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Modal from 'react-modal'
import {
  Picture,
  chooseSize,
  getFitWidth,
  getWholeSizes,
  getZoomedWidth,
} from 'data_processing/pictures'
import { useIsMobile } from 'hooks/mobile'
import { useBackToClose } from 'hooks/useBackToClose'
import { getPixels } from 'components/common/PostMedia'
import { Icon } from 'components/ui/Icon'

// A post's pictures over the whole window, one at a time, each as large as fits.
// The arrow keys, the buttons at the sides and a swipe lead to the next one.
// Escape, the X, Back and a click beside the picture close it.

// The part of the picture to look at, from 0 to 1, and where in the window
interface Zoom {
  x: number
  y: number
  left: number
  top: number
}

// What a mouse does on its way is no click
const MIN_DRAG = 4

// Someone who clicks or taps twice in this time wants it once
const DOUBLE_CLICK_MS = 400

// Two fingers make the whole page larger, on a phone and on a trackpad
const useIsPinched = () => {
  const [isPinched, setIsPinched] = useState(false)
  useEffect(() => {
    const { visualViewport } = window
    const look = () => setIsPinched(visualViewport?.scale > 1.01)
    look()
    visualViewport?.addEventListener('resize', look)
    return () => visualViewport?.removeEventListener('resize', look)
  }, [])
  return isPinched
}

const Slide = ({
  picture,
  alt,
  isCurrent,
  isNear,
  known,
  canZoom,
  zoom,
  zoomedWidth,
  isPinched,
  onClickPicture,
  close,
  stageRef,
}: {
  picture: Picture
  alt: string
  isCurrent: boolean
  // the next one is there before someone asks for it
  isNear: boolean
  // files that the page has already
  known: Set<string>
  canZoom: boolean
  zoom: Zoom | null
  zoomedWidth: number
  isPinched: boolean
  onClickPicture: (zoom: Zoom) => void
  close: () => void
  stageRef: React.RefObject<HTMLDivElement>
}) => {
  const ownRef = useRef<HTMLDivElement>(null)
  const stage = isCurrent ? stageRef : ownRef
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef({ x: 0, y: 0, distance: 0 })
  const [loaded, setLoaded] = useState('')
  const [broken, setBroken] = useState('')
  const { width, height, sizes, gif, caption } = picture
  const whole = getWholeSizes(picture)
  // On an iPhone, window.innerWidth gets smaller as two fingers enlarge the page
  const { clientWidth, clientHeight } = document.documentElement
  const fitWidth = getFitWidth(picture, {
    width: clientWidth,
    height: clientHeight,
  })
  const { src } =
    gif && isCurrent
      ? { src: gif }
      : zoom || isPinched
        ? sizes.at(-1)
        : chooseSize(whole, getPixels(fitWidth))
  // until that is there
  const before =
    loaded === src
      ? ''
      : loaded || whole.findLast(({ src }) => known.has(src))?.src

  useLayoutEffect(() => {
    if (zoom) {
      stage.current.scrollTo(
        zoom.x * zoomedWidth - zoom.left,
        (zoom.y * zoomedWidth * height) / width - zoom.top
      )
      // for the arrow keys, Space and Page Down
      stage.current.focus({ preventScroll: true })
    }
  }, [zoom, zoomedWidth, width, height, stage])

  const onClick = ({ clientX, clientY }: React.MouseEvent) => {
    if (drag.current.distance > MIN_DRAG) return
    const picture = box.current?.getBoundingClientRect()
    const x = (clientX - picture?.left) / picture?.width
    const y = (clientY - picture?.top) / picture?.height
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
      const { left, top } = stage.current.getBoundingClientRect()
      onClickPicture({ x, y, left: clientX - left, top: clientY - top })
    } else {
      close()
    }
  }

  // A finger and a trackpad move a large picture by themselves
  const onPointerDown = ({ clientX, clientY }: React.PointerEvent) => {
    drag.current = { x: clientX, y: clientY, distance: 0 }
  }
  const onPointerMove = (event: React.PointerEvent) => {
    const { clientX, clientY, pointerType, buttons } = event
    if (zoom && pointerType === 'mouse' && buttons === 1) {
      const { x, y, distance } = drag.current
      stage.current.scrollBy(x - clientX, y - clientY)
      drag.current = {
        x: clientX,
        y: clientY,
        distance: distance + Math.abs(x - clientX) + Math.abs(y - clientY),
      }
    }
  }

  return (
    <div className="slide" inert={!isCurrent}>
      <div
        className={`stage ${zoom ? 'zoomed' : canZoom ? 'can-zoom' : ''}`}
        ref={stage}
        tabIndex={zoom ? 0 : undefined}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        {broken === src ? (
          <p className="broken">This picture didn't load.</p>
        ) : (
          isNear && (
            <div
              className={`whole ${loaded ? 'loaded' : ''}`}
              ref={box}
              style={
                {
                  '--width': width,
                  '--ratio': width / height,
                  width: zoom ? zoomedWidth : undefined,
                  backgroundImage: before ? `url("${before}")` : undefined,
                } as React.CSSProperties
              }
            >
              <img
                src={src}
                alt={alt}
                draggable={!zoom}
                fetchPriority={isCurrent ? 'high' : 'low'}
                onLoad={() => setLoaded(src)}
                onError={() => setBroken(src)}
              />
            </div>
          )
        )}
      </div>
      {caption && (
        <p className="caption" dir="auto">
          {caption}
        </p>
      )}
    </div>
  )
}

const Pictures = ({
  pictures,
  start,
  close,
}: {
  pictures: Picture[]
  start: number
  close: () => void
}) => {
  const [index, setIndex] = useState(start)
  const [zoom, setZoom] = useState<Zoom | null>(null)
  const [room, setRoom] = useState({ width: 0, height: 0 })
  const [known] = useState(
    () => new Set([...document.images].map(({ src }) => src))
  )
  const slides = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const slidesWidth = useRef(0)
  const isPinched = useIsPinched()
  const toggledAt = useRef(-Infinity)
  // a phone has room for the icons only
  const forWords = useIsMobile() ? 'hide-element' : ''
  const picture = pictures[index]
  const last = pictures.length - 1

  // Also when the window gets another size, or a phone is turned
  useLayoutEffect(() => {
    const measure = () => {
      const { clientWidth } = slides.current
      if (clientWidth !== slidesWidth.current) {
        slidesWidth.current = clientWidth
        slides.current.scrollLeft = index * clientWidth
      }
      const { clientWidth: width, clientHeight: height } = stage.current
      setRoom({ width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [index])

  const fitWidth = getFitWidth(picture, room)
  const zoomedWidth = getZoomedWidth(picture, fitWidth, room)
  // a little larger is not worth a button
  const canZoom = zoomedWidth > fitWidth * 1.2

  const show = (i: number) => {
    if (i >= 0 && i <= last) {
      setZoom(null)
      setIndex(i)
      slides.current.scrollTo({
        left: i * slides.current.clientWidth,
        behavior: 'instant',
      })
    }
  }

  // a finger moves the row itself
  const onScroll = () => {
    const { scrollLeft, clientWidth } = slides.current
    const at = Math.round(scrollLeft / clientWidth)
    if (at !== index && clientWidth === slidesWidth.current) {
      setZoom(null)
      setIndex(at)
    }
  }

  const toggleZoom = (at: Zoom) => {
    const now = performance.now()
    if (now - toggledAt.current < DOUBLE_CLICK_MS) return
    toggledAt.current = now
    setZoom(zoom || !canZoom ? null : at)
  }

  // What is tall is read from its top on
  const zoomFromBar = () => {
    const isTall = picture.height > picture.width * 2
    toggleZoom({
      x: 0.5,
      y: isTall ? 0 : 0.5,
      left: room.width / 2,
      top: isTall ? 0 : room.height / 2,
    })
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { key, altKey, ctrlKey, metaKey, shiftKey } = event
      if (altKey || ctrlKey || metaKey || shiftKey) return
      const isWide = stage.current.scrollWidth > stage.current.clientWidth
      const next = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        // these move around in a large picture
        ...(!zoom && { Home: 0, End: last }),
      }[key]
      if (key === 'Escape') {
        close()
      } else if (next !== undefined && !(zoom && isWide)) {
        event.preventDefault()
        show(next)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <>
      <div className="bar">
        {(zoom || canZoom) && (
          <button type="button" className="btn text" onClick={zoomFromBar}>
            <Icon name={zoom ? 'zoomout' : 'zoomin'} />
            <span className={forWords}>{zoom ? 'Zoom out' : 'Zoom in'}</span>
          </button>
        )}
        <a
          className="btn text"
          href={picture.address}
          target="_blank"
          rel="noopener"
        >
          <Icon name="out" />
          <span className={forWords}>Open original</span>
        </a>
        <button
          type="button"
          className="icon-button large"
          aria-label="Close"
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </div>
      {/* the arrow keys work everywhere, so Tab has no need to stop here */}
      <div
        className={`slides ${isPinched ? 'pinched' : ''}`}
        ref={slides}
        tabIndex={-1}
        onScroll={onScroll}
      >
        {pictures.map((picture, i) => (
          <Slide
            key={i}
            picture={picture}
            alt={`Picture ${i + 1}`}
            isCurrent={i === index}
            isNear={Math.abs(i - index) < 2}
            known={known}
            canZoom={canZoom}
            zoom={i === index ? zoom : null}
            zoomedWidth={zoomedWidth}
            isPinched={i === index && isPinched}
            onClickPicture={toggleZoom}
            close={close}
            stageRef={stage}
          />
        ))}
      </div>
      {last > 0 && (
        <div className="turn">
          <button
            type="button"
            className="icon-button large previous"
            aria-label="Previous picture"
            aria-disabled={index === 0}
            onClick={() => show(index - 1)}
          >
            <Icon name="left" />
          </button>
          <span role="status">
            {index + 1} of {pictures.length}
          </span>
          <button
            type="button"
            className="icon-button large next"
            aria-label="Next picture"
            aria-disabled={index === last}
            onClick={() => show(index + 1)}
          >
            <Icon name="right" />
          </button>
        </div>
      )}
    </>
  )
}

export const PictureViewer = ({
  pictures,
  start,
  close,
}: {
  pictures: Picture[]
  start: number
  close: () => void
}) => {
  useBackToClose(true, close)
  return (
    <Modal
      isOpen
      onRequestClose={close}
      className="viewer"
      overlayClassName="viewer-scrim"
      contentLabel={pictures.length > 1 ? 'Pictures' : 'Picture'}
      preventScroll
    >
      <Pictures pictures={pictures} start={start} close={close} />
    </Modal>
  )
}

export default PictureViewer
