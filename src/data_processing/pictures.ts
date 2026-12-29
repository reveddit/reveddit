import { replaceAmpGTLT } from 'utils'

// The pictures of a post, as Reddit describes them: those of a gallery and those
// in a text in media_metadata, a single one in preview

export interface Size {
  width: number
  height: number
  src: string
}

export interface Picture {
  id: string
  // as it was posted
  width: number
  height: number
  // the files Reddit has of it, the smallest first. Those of a GIF don't move.
  sizes: Size[]
  gif: string
  caption: string
  // where it opens as it was posted
  address: string
}

// Its name on preview.redd.it is also the name of the file that was posted
const getOriginal = (src: string) =>
  src.replace(
    /^https:\/\/preview\.redd\.it\/([^?]+).*$/,
    'https://i.redd.it/$1'
  )

const readMetadata = (id: string, data, caption = ''): Picture | null => {
  const { p = [], s = {} } = data || {}
  const sizes: Size[] = [...p, s]
    .filter(size => size.u)
    .map(({ x, y, u }) => ({ width: x, height: y, src: replaceAmpGTLT(u) }))
  const largest = sizes.at(-1)
  // one that Reddit could not read has none
  if (!largest) {
    return null
  }
  const gif = replaceAmpGTLT(s.gif || '')
  return {
    id,
    width: s.x || largest.width,
    height: s.y || largest.height,
    sizes,
    gif,
    caption: replaceAmpGTLT(caption || ''),
    address: gif || getOriginal(largest.src),
  }
}

// Texts and links to websites have a preview too, so ask only for a post that
// is a picture
const readPreview = ({ preview, url = '' }): Picture | null => {
  const {
    id = '',
    source,
    resolutions = [],
    variants,
  } = preview?.images?.[0] || {}
  if (!source?.url) {
    return null
  }
  return {
    id,
    width: source.width,
    height: source.height,
    sizes: [...resolutions, source].map(({ width, height, url }) => ({
      width,
      height,
      src: replaceAmpGTLT(url),
    })),
    gif: replaceAmpGTLT(variants?.gif?.source?.url || ''),
    caption: '',
    address: replaceAmpGTLT(url),
  }
}

// The three ways a picture stands in a text:
//   ![img](abc "caption")
//   [caption](https://preview.redd.it/abc.jpg?width=640)
//   https://preview.redd.it/abc.jpg?width=640
// Captions have a limit so that a text of nothing but brackets is no work.
const ADDRESS = 'https://(?:preview|i)\\.redd\\.it/([^\\s./?)]+)\\.[^\\s)]+'
const IN_QUOTES = '(?:\\s+"((?:\\\\.|[^"\\\\\\n]){0,500})")?'
const PICTURE_IN_TEXT = new RegExp(
  [
    `!\\[(?:img|gif)\\]\\(([\\w-]+)${IN_QUOTES}\\)`,
    `!?\\[((?:\\\\.|[^\\]\\\\\\n]){0,500})\\]\\(${ADDRESS}${IN_QUOTES}\\)`,
    ADDRESS,
  ].join('|'),
  'g'
)

export type TextPart = string | Picture

// A text, cut where a picture stands in it
const splitText = (text: string, media_metadata = {}): TextPart[] => {
  const parts: TextPart[] = []
  let start = 0
  for (const match of text.matchAll(PICTURE_IN_TEXT)) {
    const [whole, name, quoted, inBrackets, idInBrackets, , idAlone] = match
    const id = name || idInBrackets || idAlone
    const caption = quoted || inBrackets || ''
    const picture = readMetadata(
      id,
      media_metadata[id],
      caption.replace(/\\(.)/g, '$1').trim()
    )
    if (picture) {
      parts.push(text.slice(start, match.index), picture)
      start = match.index + whole.length
    }
  }
  return [...parts, text.slice(start)]
}

export const isPicture = (part: TextPart): part is Picture =>
  typeof part !== 'string'

// The text of a post with the pictures in it, and its other pictures in the
// order they were posted in. The keys of media_metadata have no order.
export const readPictures = ({
  selftext = '',
  media_metadata,
  gallery_data,
  post_hint,
  ...post
}: Record<string, any>): { text: TextPart[]; pictures: Picture[] } => {
  if (!media_metadata) {
    const picture = post_hint === 'image' ? readPreview(post as any) : null
    return { text: [selftext], pictures: picture ? [picture] : [] }
  }
  const text = splitText(selftext, media_metadata)
  const inText = new Set(text.filter(isPicture).map(({ id }) => id))
  const items: Array<{ media_id: string; caption?: string }> =
    gallery_data?.items ||
    Object.keys(media_metadata).map(media_id => ({ media_id }))
  return {
    text,
    pictures: items
      .filter(({ media_id }) => !inText.has(media_id))
      .map(({ media_id, caption }) =>
        readMetadata(media_id, media_metadata[media_id], caption)
      )
      .filter(Boolean),
  }
}

// ---- how large ----

// Three quarters of the pixels of a sharp picture still look sharp, and often
// save the largest file
const ENOUGH = 0.75

// The smallest file that will do for this many pixels
export const chooseSize = (sizes: Size[], width: number): Size =>
  sizes.find(size => size.width >= width * ENOUGH) || sizes.at(-1)

// All but the picture as it was posted, which can have many megabytes
const LARGEST_PREVIEW = 1080

export const getSmallSizes = ({ sizes }: Picture): Size[] => {
  const small = sizes.filter(({ width }) => width <= LARGEST_PREVIEW)
  return small.length ? small : sizes
}

// Reddit cuts the smaller files of a very tall picture down to twice their
// width
export const getWholeSizes = ({ width, height, sizes }: Picture): Size[] => {
  const whole = sizes.filter(
    size => Math.abs((size.height * width) / (size.width * height) - 1) < 0.05
  )
  return whole.length ? whole : sizes.slice(-1)
}

// In a post, a picture is whole unless it is taller or wider than this
const NARROWEST = 1 / 2
const WIDEST = 2

export const getRatio = ({ width, height }: Picture) =>
  Math.min(WIDEST, Math.max(NARROWEST, width / height || 1))

export const fitBox = (
  picture: Picture,
  maxWidth: number,
  maxHeight: number
) => {
  const ratio = getRatio(picture)
  const width = Math.min(maxWidth, maxHeight * ratio, picture.width || Infinity)
  return { width: Math.round(width), height: Math.round(width / ratio) }
}

// How many pictures one row has room for, and its height. It is lower where
// that lets more of them in.
export const fitRow = (
  ratios: number[],
  room: number,
  { gap, highest, lowest }: { gap: number; highest: number; lowest: number }
) => {
  for (let numShown = ratios.length; numShown > 1; numShown--) {
    const total = ratios.slice(0, numShown).reduce((sum, ratio) => sum + ratio)
    const height = Math.floor((room - gap * (numShown - 1)) / total)
    if (height >= lowest) {
      return { numShown, height: Math.min(height, highest) }
    }
  }
  return {
    numShown: 1,
    height: Math.min(highest, Math.floor(room / ratios[0])),
  }
}

interface Room {
  width: number
  height: number
}

// As large as there is room for, but no larger than it is
export const getFitWidth = ({ width, height }: Picture, room: Room) =>
  Math.min(width, room.width, (room.height * width) / height)

// Twice that, or until it fills all of the room
export const getZoomedWidth = (
  { width, height }: Picture,
  fitWidth: number,
  room: Room
) =>
  Math.min(
    width,
    Math.max(fitWidth * 2, room.width, (room.height * width) / height)
  )
