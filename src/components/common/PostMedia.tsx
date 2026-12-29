import React, { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { parse, redditThumbnails, replaceAmpGTLT } from 'utils'
import {
  Picture,
  TextPart,
  chooseSize,
  fitBox,
  fitRow,
  getRatio,
  getSmallSizes,
  isPicture,
} from 'data_processing/pictures'
import { useIsMobile } from 'hooks/mobile'
import { Icon, IconName } from 'components/ui/Icon'

// What a post has beside its words. A picture opens in the viewer
// (PictureViewer.tsx), a small preview leads to the website the post links to,
// and the sign in the corner says which of the two it is.

const Sign = ({ name }: { name: IconName }) => (
  <span className="sign">
    <Icon name={name} />
  </span>
)

// The screen's own pixels. More than two for each of the page's make no
// difference that anyone sees.
export const getPixels = (width: number) =>
  width * Math.min(window.devicePixelRatio || 1, 2)

// ---- what a click opens in the viewer ----

export interface Opens {
  open: (picture: Picture) => void
  // marked as a spoiler, and not opened yet
  isCovered: boolean
}

const Tile = ({
  picture,
  width,
  height,
  label,
  numMore = 0,
  open,
  isCovered,
}: Opens & {
  picture: Picture
  width: number
  height: number
  label: string
  // that the row has no room for
  numMore?: number
}) => {
  // what is cut off at the sides needs pixels too
  const wholeWidth = Math.max(width, (height * picture.width) / picture.height)
  const about = [
    isCovered ? 'a spoiler' : picture.caption,
    picture.gif && 'GIF',
    numMore > 0 && `+${numMore} more`,
  ].filter(Boolean)
  return (
    <button
      type="button"
      className={`post-picture ${isCovered ? 'covered' : ''}`}
      style={{ width, aspectRatio: `${width} / ${height}` }}
      aria-label={`Enlarge ${label}${about.length ? ': ' : ''}${about.join(', ')}`}
      onClick={() => open(picture)}
    >
      <img
        src={chooseSize(getSmallSizes(picture), getPixels(wholeWidth)).src}
        alt=""
        loading="lazy"
      />
      {isCovered && <span className="cover">Spoiler</span>}
      {numMore > 0 && <span className="cover more">+{numMore}</span>}
      {picture.gif && <span className="kind">GIF</span>}
      {!numMore && <Sign name="fullscreen" />}
    </button>
  )
}

// Beside the title, or on a phone below it
export const OnePicture = ({ picture, ...opens }: Opens & { picture }) => {
  const isMobile = useIsMobile()
  const box = isMobile ? fitBox(picture, 400, 240) : fitBox(picture, 200, 130)
  return (
    <div className="one-picture">
      <Tile picture={picture} label="the picture" {...box} {...opens} />
    </div>
  )
}

const GAP = 8

// As many as fit in one row. The last one says how many more there are.
export const PictureRow = ({
  pictures,
  ...opens
}: Opens & { pictures: Picture[] }) => {
  const ruler = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const isMobile = useIsMobile()

  useLayoutEffect(() => {
    const measure = () => setRoom(ruler.current.clientWidth)
    measure()
    // before the browser draws the row at its new width
    const observer = new ResizeObserver(() => flushSync(measure))
    observer.observe(ruler.current)
    return () => observer.disconnect()
  }, [])

  const { numShown, height } = fitRow(pictures.map(getRatio), room, {
    gap: GAP,
    highest: 130,
    lowest: isMobile ? 90 : 110,
  })
  return (
    <>
      {/* as wide as the row, but what is in the row can't change its size */}
      <div ref={ruler} />
      {/* a folded post has no room */}
      {room > 0 && (
        <div className="picture-row" style={{ gap: GAP }}>
          {pictures.slice(0, numShown).map((picture, i) => (
            <Tile
              key={i}
              picture={picture}
              width={height * getRatio(picture)}
              height={height}
              label={`picture ${i + 1} of ${pictures.length}`}
              numMore={i === numShown - 1 ? pictures.length - numShown : 0}
              {...opens}
            />
          ))}
        </div>
      )}
    </>
  )
}

const Text = ({ text }) =>
  text.trim() ? (
    <div dir="auto" dangerouslySetInnerHTML={{ __html: parse(text) }} />
  ) : null

// A post's text with the pictures in it
export const Selftext = ({ text, ...opens }: Opens & { text: TextPart[] }) => {
  const isMobile = useIsMobile()
  return text.map((part, i) =>
    isPicture(part) ? (
      <figure key={i}>
        <Tile
          picture={part}
          label="the picture"
          {...fitBox(part, isMobile ? 400 : 640, 420)}
          {...opens}
        />
        {part.caption && <figcaption dir="auto">{part.caption}</figcaption>}
      </figure>
    ) : (
      <Text key={i} text={part} />
    )
  )
}

// ---- what leads elsewhere ----

export const getThumbnail = ({ archive_thumbnail, thumbnail }) =>
  archive_thumbnail ||
  (![...redditThumbnails, 'spoiler'].includes(thumbnail) && thumbnail) ||
  ''

// Half its size, as on Reddit. The title beside it is the same link, so the
// keyboard and a screen reader skip this one.
export const Thumbnail = ({ post, address, isVideo }) => {
  const width = (post.thumbnail_width || 140) / 2
  const height = (post.thumbnail_height || 140) / 2
  const box = { width, aspectRatio: `${width} / ${height}` }
  const image = <img src={replaceAmpGTLT(getThumbnail(post))} alt="" />
  return (
    <div className="thumbnail">
      {address ? (
        <a
          className="post-picture"
          style={box}
          href={address}
          tabIndex={-1}
          aria-hidden="true"
        >
          {image}
          <Sign name={isVideo ? 'play' : 'out'} />
        </a>
      ) : (
        <span className="post-picture" style={box}>
          {image}
        </span>
      )}
    </div>
  )
}
