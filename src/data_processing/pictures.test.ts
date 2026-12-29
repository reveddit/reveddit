import { describe, expect, it, vi } from 'vitest'
import {
  chooseSize,
  fitBox,
  fitRow,
  getFitWidth,
  getSmallSizes,
  getWholeSizes,
  getZoomedWidth,
  isPicture,
  readPictures,
} from 'data_processing/pictures'

vi.mock('snuownd', () => ({ default: { getParser: () => ({}) } }))
vi.mock('components/ui/Links', () => ({
  NewWindowLink: () => null,
  LinkWithCloseModal: () => null,
}))

const WIDTHS = [108, 216, 320, 640, 960, 1080]

// As Reddit sends them, with the smaller files of a tall picture cut down
const getFile = (id, x, y) => ({
  x,
  y,
  u: `https://preview.redd.it/${id}.jpg?width=${x}&amp;auto=webp&amp;s=made-up`,
})
const getMetadata = (id, width = 3000, height = 2000) => ({
  status: 'valid',
  e: 'Image',
  id,
  p: WIDTHS.filter(x => x < width).map(x =>
    getFile(id, x, Math.min(2 * x, Math.round((x * height) / width)))
  ),
  s: getFile(id, width, height),
})
const getAll = (...ids) =>
  Object.fromEntries(ids.map(id => [id, getMetadata(id)]))
const inText = (id, ext = 'jpg') =>
  `https://preview.redd.it/${id}.${ext}?width=640&auto=webp&s=made-up`
const readOne = (width, height) =>
  readPictures({ media_metadata: { a: getMetadata('a', width, height) } })
    .pictures[0]
const ids = pictures => pictures.map(({ id }) => id).join('')
// its words, and the ids of the pictures between them
const show = text =>
  text.map(part => (isPicture(part) ? `[${part.id}]` : part)).join('')

describe('the pictures of a post', () => {
  it('are in the order of the gallery, with their captions', () => {
    const { pictures } = readPictures({
      media_metadata: getAll('c', 'a', 'b'),
      gallery_data: {
        items: [
          { media_id: 'a', caption: 'First' },
          { media_id: 'b' },
          { media_id: 'c', caption: 'Thin (&lt;.25") &amp; flat' },
        ],
      },
    })
    expect(ids(pictures)).toBe('abc')
    expect(pictures.map(({ caption }) => caption)).toEqual([
      'First',
      '',
      'Thin (<.25") & flat',
    ])
  })

  it('are all there without an order, as in an old copy', () => {
    const { pictures } = readPictures({ media_metadata: getAll('c', 'a') })
    expect(ids(pictures)).toBe('ca')
  })

  it('leave out what Reddit could not read', () => {
    const { pictures } = readPictures({
      media_metadata: { ...getAll('a'), b: { status: 'failed' }, c: null },
      gallery_data: {
        items: ['b', 'a', 'c', 'unknown'].map(media_id => ({ media_id })),
      },
    })
    expect(ids(pictures)).toBe('a')
  })

  it('have the address of the file that was posted', () => {
    const picture = readOne(3000, 2000)
    expect(picture.address).toBe('https://i.redd.it/a.jpg')
    expect(picture.sizes[0].src).toBe(
      'https://preview.redd.it/a.jpg?width=108&auto=webp&s=made-up'
    )
  })

  it('can move', () => {
    const gif = 'https://i.redd.it/a.gif'
    const { p } = getMetadata('a', 640, 480)
    const media_metadata = {
      a: { e: 'AnimatedImage', p, s: { x: 640, y: 480, gif } },
    }
    const [picture] = readPictures({ media_metadata }).pictures
    expect(picture).toMatchObject({ gif, address: gif, width: 640 })
    expect(picture.sizes.at(-1).width).toBe(320)
  })

  it('can be a single one, and a website or a text is none', () => {
    const post = {
      url: 'https://i.redd.it/a.jpg?a=1&amp;b=2',
      preview: {
        images: [
          {
            id: 'a',
            source: { url: 'https://preview.redd.it/a.jpg?s=1', width: 900 },
            resolutions: [{ url: 'https://preview.redd.it/a.jpg', width: 108 }],
          },
        ],
      },
    }
    const read = post_hint => readPictures({ ...post, post_hint }).pictures
    expect(read('image')).toMatchObject([
      { address: 'https://i.redd.it/a.jpg?a=1&b=2', gif: '', width: 900 },
    ])
    expect(read('link')).toEqual([])
    expect(read('self')).toEqual([])
    expect(readPictures({ post_hint: 'image' }).pictures).toEqual([])
  })
})

describe('the pictures in a text', () => {
  const read = (selftext, ...known) =>
    readPictures({ selftext, media_metadata: getAll(...known) })

  it('stand where they are in it, and nowhere else', () => {
    const { text, pictures } = read(
      `One\n\n${inText('a')}\n\nTwo\n\n[Its caption](${inText('b')})\n\nEnd`,
      'c',
      'b',
      'a'
    )
    expect(show(text)).toBe('One\n\n[a]\n\nTwo\n\n[b]\n\nEnd')
    expect(text.filter(isPicture).map(({ caption }) => caption)).toEqual([
      '',
      'Its caption',
    ])
    expect(ids(pictures)).toBe('c')
  })

  it('have captions with brackets, and links with a title', () => {
    const { text } = read(
      `[A \\[small\\] one](${inText('a')} "a title") (${inText('b')})`,
      'a',
      'b'
    )
    expect(show(text)).toBe('[a] ([b])')
    expect(text.filter(isPicture)[0].caption).toBe('A [small] one')
  })

  it('can have their names only', () => {
    const { text, pictures } = read(
      'x\n\n![img](a "Its \\"own\\" caption")\n\n![gif](b)\n\n![img](other)',
      'a',
      'b'
    )
    expect(show(text)).toBe('x\n\n[a]\n\n[b]\n\n![img](other)')
    expect(text.filter(isPicture).map(({ caption }) => caption)).toEqual([
      'Its "own" caption',
      '',
    ])
    expect(pictures).toEqual([])
  })

  it('are found at once in a text full of brackets', () => {
    const selftext = '['.repeat(40000) + inText('a')
    const start = performance.now()
    expect(read(selftext, 'a').text.filter(isPicture)).toHaveLength(1)
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it('can be GIFs', () => {
    expect(show(read('x https://i.redd.it/a.gif y', 'a').text)).toBe('x [a] y')
  })

  it('leave a link to any other picture in its sentence', () => {
    const selftext = `See ${inText('other')} and [this](${inText('b')}) too.`
    expect(read(selftext, 'a').text).toEqual([selftext])
    expect(readPictures({ selftext }).text).toEqual([selftext])
  })
})

describe('the file to load', () => {
  it('has enough pixels, and no more than that', () => {
    const { sizes } = readOne(3000, 2000)
    expect(chooseSize(sizes, 200).width).toBe(216)
    // 320 still looks sharp there
    expect(chooseSize(sizes, 400).width).toBe(320)
    expect(chooseSize(sizes, 1400).width).toBe(1080)
    expect(chooseSize(sizes, 2000).width).toBe(3000)
    expect(chooseSize(sizes, 9000).width).toBe(3000)
  })

  it('is never the largest one for a small picture', () => {
    expect(getSmallSizes(readOne(3000, 2000)).at(-1).width).toBe(1080)
    expect(getSmallSizes(readOne(640, 480)).at(-1).width).toBe(640)
  })

  it('has all of a tall picture where that is what it is for', () => {
    const tall = readOne(1080, 4600)
    expect(tall.sizes.map(({ height }) => height)).toContain(640)
    expect(getWholeSizes(tall).map(({ height }) => height)).toEqual([4600])
    expect(getWholeSizes(readOne(3000, 2000))).toHaveLength(7)
  })
})

describe('the size in a post', () => {
  it('has the shape of the picture', () => {
    const wide = { width: 173, height: 130 }
    expect(fitBox(readOne(4000, 3000), 200, 130)).toEqual(wide)
    expect(fitBox(readOne(3000, 4000), 200, 130)).toEqual({
      width: 98,
      height: 130,
    })
  })

  it('cuts off what is very tall or very wide', () => {
    expect(fitBox(readOne(1080, 4600), 200, 130)).toEqual({
      width: 65,
      height: 130,
    })
    expect(fitBox(readOne(6000, 1000), 200, 130)).toEqual({
      width: 200,
      height: 100,
    })
  })

  it('is not larger than the picture', () => {
    const icon = { width: 64, height: 64 }
    expect(fitBox(readOne(64, 64), 200, 130)).toEqual(icon)
  })
})

describe('a row of pictures', () => {
  const limits = { gap: 8, highest: 130, lowest: 110 }

  it('is as high as it can be where all have room', () => {
    expect(fitRow([1, 1, 1], 992, limits)).toEqual({ numShown: 3, height: 130 })
  })

  it('is lower to have room for more', () => {
    // (992 - 7 * 8) / 8
    expect(fitRow(Array(8).fill(1), 992, limits)).toEqual({
      numShown: 8,
      height: 117,
    })
  })

  it('shows the first ones where that is not enough', () => {
    expect(fitRow(Array(20).fill(1), 992, limits)).toEqual({
      numShown: 8,
      height: 117,
    })
  })

  it('shows one where even two are too many', () => {
    expect(fitRow([2, 2], 200, limits)).toEqual({ numShown: 1, height: 100 })
  })
})

describe('the size in the viewer', () => {
  const room = { width: 1300, height: 800 }
  const getZoomed = (width, height) => {
    const picture = readOne(width, height)
    return getZoomedWidth(picture, getFitWidth(picture, room), room)
  }

  it('is as large as the window lets it be', () => {
    expect(getFitWidth(readOne(3000, 6000), room)).toBe(400)
    expect(getFitWidth(readOne(6500, 1000), room)).toBe(1300)
    expect(getFitWidth(readOne(300, 300), room)).toBe(300)
  })

  it('is twice that at a click', () => {
    expect(getZoomed(4000, 4000)).toBe(1600)
  })

  it('fills the window with what is tall or wide', () => {
    expect(getZoomed(2000, 8000)).toBe(1300)
    expect(getZoomed(8000, 2000)).toBe(3200)
  })

  it('is never larger than the picture', () => {
    expect(getZoomed(1080, 4600)).toBe(1080)
    expect(getZoomed(300, 300)).toBe(300)
  })
})
