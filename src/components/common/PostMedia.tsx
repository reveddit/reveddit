import React, { useState } from 'react'
import { parse, replaceAmpGTLT } from 'utils'

// A post's pictures, as Reddit describes them in media_metadata

interface Preview {
  // width, height and address
  x: number
  y: number
  u: string
}

// [words](https://preview.redd.it/abc.jpg?width=640), or the address alone
const pictureInText =
  /((?:\[[^\]]*\]\()?https:\/\/preview\.redd\.it\/[^\s)]+\)?)/
const partsOfPicture =
  /^(?:\[([^\]]*)\]\()?https:\/\/preview\.redd\.it\/([^.]+)\.[^)\s]+\)?$/

const MAX_WIDTH = 720

const Text = ({ text }) =>
  text.trim() ? (
    <div dir="auto" dangerouslySetInnerHTML={{ __html: parse(text) }} />
  ) : null

// The sizes Reddit has of a picture, the largest one last
const getSizes = (picture): Preview[] =>
  [...(picture?.p || []), picture?.s].filter(size => size?.u)

const Picture = ({
  sizes,
  maxWidth,
  alt = '',
}: {
  sizes: Preview[]
  maxWidth: number
  alt?: string
}) => {
  const { x, y, u } = sizes.findLast(size => size.x <= maxWidth) || sizes[0]
  return <img width={x} height={y} src={replaceAmpGTLT(u)} alt={alt} />
}

const getMaxWidth = () => Math.min(window.innerWidth - 40, MAX_WIDTH)

// A post's text with the pictures in it
export const Selftext = ({ selftext, media_metadata = undefined }) => {
  if (!media_metadata) {
    return <Text text={selftext} />
  }
  return selftext.split(pictureInText).map((part, i) => {
    const [, caption, id] = part.match(partsOfPicture) || []
    const sizes = getSizes(media_metadata[id])
    return sizes.length ? (
      <figure key={i}>
        <Picture sizes={sizes} maxWidth={getMaxWidth()} alt={caption} />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    ) : (
      <Text key={i} text={part} />
    )
  })
}

// The pictures of a post that has them in place of a text: small, and a click
// makes one large
export const Gallery = ({ media_metadata, isInText = _id => false }) => {
  const [openID, setOpenID] = useState('')
  const pictures = Object.entries<any>(media_metadata).filter(
    ([id, picture]) =>
      picture.e === 'Image' && picture.p?.length && !isInText(id)
  )
  if (!pictures.length) {
    return null
  }
  return (
    <div className="media">
      {pictures.map(([id, picture], i) => {
        const isOpen = id === openID
        return (
          (isOpen || !openID) && (
            <button
              type="button"
              key={id}
              aria-expanded={isOpen}
              aria-label={`Picture ${i + 1} of ${pictures.length}: ${isOpen ? 'make it small' : 'enlarge'}`}
              onClick={() => setOpenID(isOpen ? '' : id)}
            >
              <Picture
                sizes={isOpen ? getSizes(picture) : [picture.p[0]]}
                maxWidth={window.innerWidth - 40}
              />
            </button>
          )
        )
      })}
    </div>
  )
}
