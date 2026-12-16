/** A box drawn on the sheet, in pixels of the photo. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
  /** Share of its inside that is covered with ink: a tick, or nothing. */
  ink: number
  /** Ticked or not: not sure, to be checked by the user. */
  doubtful: boolean
}

/** From this much ink on, a box is ticked; around it, nobody knows. */
const TICK = 0.04
const DOUBT = { from: 0.012, to: 0.08 }

export const isTicked = ({ ink }: Box) => ink > TICK

/** A photo, as a canvas gives it: red, green, blue, opacity. */
export interface Photo {
  data: Uint8ClampedArray
  width: number
  height: number
}

/** The sizes looked for, once the photo is brought to PHOTO_SIZE (photo.ts). */
const SIZES = { from: 22, to: 46, step: 3 }
/** Hand-drawn sides are not straight: how far from the line their ink still counts. */
const WOBBLE = 3
/** How complete the outline has to be, from 0 to 1. */
const OUTLINE = 0.86

/** One value per pixel, with which the sum of any rectangle takes four reads. */
class Sums {
  private readonly sums: Float64Array
  private readonly stride: number

  constructor(values: Uint8Array, width: number, height: number) {
    this.stride = width + 1
    this.sums = new Float64Array(this.stride * (height + 1))
    for (let y = 0; y < height; y++) {
      let line = 0
      for (let x = 0; x < width; x++) {
        line += values[y * width + x]!
        this.sums[(y + 1) * this.stride + x + 1] = this.sums[y * this.stride + x + 1]! + line
      }
    }
  }

  of(left: number, top: number, right: number, bottom: number): number {
    const at = (x: number, y: number) => this.sums[y * this.stride + x]!
    return at(right, bottom) - at(right, top) - at(left, bottom) + at(left, top)
  }
}

/**
 * 1 where there is ink: darker than the paper around it, whatever the light,
 * in one of the three colours at least (a red pen is only dark in blue and green).
 */
function findInk({ data, width, height }: Photo, sensitivity: number): Uint8Array {
  const AROUND = 25
  const darkest = new Uint8Array(width * height)
  for (let i = 0; i < darkest.length; i++) {
    darkest[i] = Math.min(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!)
  }
  const sums = new Sums(darkest, width, height)
  const ink = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - AROUND)
    const bottom = Math.min(height, y + AROUND + 1)
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - AROUND)
      const right = Math.min(width, x + AROUND + 1)
      const paper = sums.of(left, top, right, bottom) / ((right - left) * (bottom - top))
      if (darkest[y * width + x]! < sensitivity * paper) ink[y * width + x] = 1
    }
  }
  return ink
}

/** Every place where the four sides of a box are mostly there; the best one when several overlap. */
function findOutlines(ink: Uint8Array, width: number, height: number): Box[] {
  // Ink spread sideways for the vertical sides, up and down for the horizontal ones, summed along them.
  const upright = new Uint8Array(width * height)
  const level = new Uint8Array(width * height)
  for (let y = WOBBLE; y < height - WOBBLE; y++) {
    for (let x = WOBBLE; x < width - WOBBLE; x++) {
      if (!ink[y * width + x]) continue
      for (let d = -WOBBLE; d <= WOBBLE; d++) {
        upright[y * width + x + d] = 1
        level[(y + d) * width + x] = 1
      }
    }
  }
  const down = new Int32Array(width * (height + 1))
  const along = new Int32Array((width + 1) * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      down[(y + 1) * width + x] = down[y * width + x]! + upright[y * width + x]!
      along[y * (width + 1) + x + 1] = along[y * (width + 1) + x]! + level[y * width + x]!
    }
  }

  const found: { box: Box; score: number }[] = []
  for (let w = SIZES.from; w <= SIZES.to; w += SIZES.step) {
    for (let h = SIZES.from; h <= SIZES.to; h += SIZES.step) {
      if (w / h < 0.65 || w / h > 1.5) continue
      const vertical = (x: number, y: number) =>
        (down[(y + h) * width + x]! - down[y * width + x]!) / h
      const horizontal = (x: number, y: number) =>
        (along[y * (width + 1) + x + w]! - along[y * (width + 1) + x]!) / w
      for (let y = 0; y < height - h; y++) {
        for (let x = 0; x < width - w; x++) {
          const left = vertical(x, y)
          if (left < 0.7) continue
          const right = vertical(x + w, y)
          if (right < 0.7) continue
          const top = horizontal(x, y)
          if (top < 0.7) continue
          const bottom = horizontal(x, y + h)
          const score =
            Math.min(left, right, top, bottom) * 0.6 + (left + right + top + bottom) * 0.1
          if (score > OUTLINE) {
            // At equal scores, the whole box rather than a part of it.
            found.push({
              box: { x, y, width: w, height: h, ink: 0, doubtful: false },
              score: score + 0.0008 * (w + h),
            })
          }
        }
      }
    }
  }
  found.sort((a, b) => b.score - a.score)
  const kept: Box[] = []
  for (const { box } of found) {
    const apart = (other: Box) =>
      Math.abs(box.y + box.height / 2 - other.y - other.height / 2) >
        (box.height + other.height) * 0.36 ||
      Math.abs(box.x + box.width / 2 - other.x - other.width / 2) > (box.width + other.width) * 0.36
    if (kept.every(apart)) kept.push(box)
  }
  return kept
}

/** Share of ink of a whole column or line of pixels, at a given place. */
type InkAt = (at: number) => number

/** The first line met from the inside that is mostly ink, followed up to its darkest part. */
function nearSide(from: number, outwards: 1 | -1, depth: number, inkAt: InkAt): number {
  for (let at = from - outwards * depth; at !== from + outwards * 7; at += outwards) {
    if (inkAt(at) < 0.9) continue
    while (inkAt(at + outwards) > inkAt(at)) at += outwards
    return at
  }
  return from
}

/** The line with the most ink around the place. */
function strongSide(from: number, inkAt: InkAt): number {
  let best = from
  for (let at = from - 6; at <= from + 6; at++) if (inkAt(at) > inkAt(best)) best = at
  return best
}

/**
 * The box on its real sides, and the ink inside it. Two ways to find them, each
 * with its trap: the near side can be the flat bottom of a tick, the strong one
 * the side of the next box. The one that gives a box of the usual size is right.
 */
function measure(box: Box, usual: number, ink: Sums, width: number, height: number): Box {
  const { x, y } = box
  const right = x + box.width
  const bottom = y + box.height
  // Away from the corners, where the other sides are.
  const aside = Math.round(box.width * 0.2)
  const apart = Math.round(box.height * 0.2)
  const column = (at: number) =>
    at < 0 || at >= width
      ? 0
      : ink.of(at, y + apart, at + 1, bottom - apart) / (box.height - 2 * apart)
  const line = (at: number) =>
    at < 0 || at >= height
      ? 0
      : ink.of(x + aside, at, right - aside, at + 1) / (box.width - 2 * aside)

  const within = (left: number, top: number, farRight: number, low: number): Box => {
    const size = { width: farRight - left, height: low - top }
    const margin = Math.round(Math.min(size.width, size.height) * 0.22)
    const area = Math.max(1, (size.width - 2 * margin) * (size.height - 2 * margin))
    const inside = ink.of(left + margin, top + margin, farRight - margin, low - margin)
    return { x: left, y: top, ...size, ink: inside / area, doubtful: false }
  }
  const near = within(
    nearSide(x, -1, aside, column),
    nearSide(y, -1, apart + 3, line),
    nearSide(right, 1, aside, column),
    nearSide(bottom, 1, apart + 3, line),
  )
  const strong = within(
    strongSide(x, column),
    strongSide(y, line),
    strongSide(right, column),
    strongSide(bottom, line),
  )
  const oddness = (one: Box) => Math.abs(one.width - usual) + Math.abs(one.height - usual)
  const best = oddness(near) <= oddness(strong) ? near : strong
  const doubtful =
    isTicked(near) !== isTicked(strong) || (best.ink > DOUBT.from && best.ink < DOUBT.to)
  return { ...best, doubtful }
}

export function findBoxes(photo: Photo): Box[] {
  const { width, height } = photo
  const outlines = findOutlines(findInk(photo, 0.8), width, height)
  // A more sensitive eye for the ticks: some are pale, and there is nothing else inside.
  const ink = new Sums(findInk(photo, 0.87), width, height)
  const usual = [...outlines].sort((a, b) => a.width - b.width)[outlines.length >> 1]?.width ?? 0
  return outlines.map((box) => measure(box, usual, ink, width, height))
}
