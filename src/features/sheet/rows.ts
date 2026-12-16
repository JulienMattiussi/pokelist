import type { Box } from './boxes'

/** The boxes of one card, from left to right. */
export type Row = Box[]

const middle = (box: Box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
const first = <T>(list: T[]) => list[0]!
const last = <T>(list: T[]) => list[list.length - 1]!

/** Boxes one under the other. */
function stack(boxes: Box[], size: number): Box[][] {
  const stacks: Box[][] = []
  for (const box of [...boxes].sort((a, b) => middle(a).y - middle(b).y)) {
    let best: { stack: Box[]; far: number } | null = null
    for (const candidate of stacks) {
      const above = middle(last(candidate))
      const down = middle(box).y - above.y
      const aside = Math.abs(middle(box).x - above.x)
      if (down < size * 0.6 || down > size * 4 || aside > size * 0.75) continue
      const far = down + 2 * aside
      if (!best || far < best.far) best = { stack: candidate, far }
    }
    if (best) best.stack.push(box)
    else stacks.push([box])
  }
  return stacks
}

/** The secret cards are often listed under the others, after a space. */
function cutAtGaps(column: Box[]): Box[][] {
  const gaps = column.slice(1).map((box, i) => middle(box).y - middle(column[i]!).y)
  const usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] ?? 0
  const parts = [[first(column)]]
  gaps.forEach((gap, i) => {
    if (gap > usual * 1.6) parts.push([])
    last(parts).push(column[i + 1]!)
  })
  return parts
}

const topOf = (column: Box[]) => middle(first(column)).y
const bottomOf = (column: Box[]) => middle(last(column)).y

/** Share of these boxes with another one right beside, on their left or on their right. */
function besideShare(column: Box[], boxes: Box[], side: 'left' | 'right', size: number): number {
  const direction = side === 'left' ? -1 : 1
  const hasNeighbour = (box: Box) =>
    boxes.some((other) => {
      const across = (middle(other).x - middle(box).x) * direction
      const level = Math.abs(middle(other).y - middle(box).y)
      return level < size * 0.7 && across > size * 0.5 && across < size * 2.9
    })
  return column.filter(hasNeighbour).length / column.length
}

/** What looks like a box and is none: a digit just before a real one, the frame of the title. */
function dropIntruders(boxes: Box[], size: number): Box[] {
  const stacks = stack(boxes, size)
  const digits = stacks.filter(
    (one) =>
      one.length < 3 &&
      besideShare(one, boxes, 'right', size) === 1 &&
      besideShare(one, boxes, 'left', size) === 0,
  )
  // The columns of the first block start at about the same height.
  const parts = stacks.flatMap(cutAtGaps)
  const columns = parts.filter(({ length }) => length >= 5).sort((a, b) => topOf(a) - topOf(b))
  const tops = columns.filter((one) => topOf(one) < bottomOf(first(columns))).map(topOf)
  const listTop = tops[tops.length >> 1] ?? 0
  const title = parts.filter((one) => one.length < 5 && bottomOf(one) < listTop - size)
  const intruders = new Set([...digits, ...title].flat())
  return boxes.filter((box) => !intruders.has(box))
}

/** A column that steps aside halfway is still one column. */
function joinBroken(columns: Box[][], size: number): Box[][] {
  const whole: Box[][] = []
  for (const column of columns) {
    const start = whole.find((other) => {
      const [upper, lower] = topOf(other) < topOf(column) ? [other, column] : [column, other]
      return (
        bottomOf(upper) < topOf(lower) &&
        Math.abs(middle(last(upper)).x - middle(first(lower)).x) < size * 2
      )
    })
    if (!start) whole.push([...column])
    else {
      start.push(...column)
      start.sort((a, b) => middle(a).y - middle(b).y)
    }
  }
  return whole
}

/** As one reads: the columns side by side from left to right, then those below them. */
function inReadingOrder(columns: Box[][], size: number): Box[][] {
  const blocks: Box[][][] = []
  for (const column of [...columns].sort((a, b) => topOf(a) - topOf(b))) {
    const block = blocks.find((one) => topOf(column) < Math.max(...one.map(bottomOf)))
    if (block) block.push(column)
    else blocks.push([column])
  }
  return blocks.flatMap((block) =>
    joinBroken(
      block.sort((a, b) => middle(first(a)).x - middle(first(b)).x),
      size,
    ),
  )
}

/**
 * Each box with a row, without ever crossing: drawn in one go, a second column
 * drifts away from the first one, sometimes by half a row.
 * Returns the row of each box, in order.
 */
export function pairInOrder(rows: number[], boxes: number[]): number[] {
  // cost[b][r]: the b first boxes placed among the r first rows.
  const cost = [new Array<number>(rows.length + 1).fill(0)]
  for (let b = 1; b <= boxes.length; b++) {
    const line = new Array<number>(rows.length + 1).fill(Infinity)
    for (let r = b; r <= rows.length; r++) {
      const here = cost[b - 1]![r - 1]! + (boxes[b - 1]! - rows[r - 1]!) ** 2
      line[r] = Math.min(line[r - 1]!, here)
    }
    cost.push(line)
  }
  const pairs: number[] = []
  let r = rows.length
  for (let b = boxes.length; b > 0; b--) {
    while (r > b && cost[b]![r] === cost[b]![r - 1]) r--
    pairs.unshift(--r)
  }
  return pairs
}

/** The rows of the sheet, in the order of the cards. No digit is read. */
export function findRows(found: Box[]): Row[] {
  if (found.length === 0) return []
  const size = [...found].sort((a, b) => a.width - b.width)[found.length >> 1]!.width
  const boxes = dropIntruders(found, size)
  const stacks = stack(boxes, size)
  const isFirst = (one: Box[]) => besideShare(one, boxes, 'left', size) < 0.4
  const columns = inReadingOrder(stacks.filter(isFirst).flatMap(cutAtGaps), size)

  // The other boxes go to the nearest column on their left.
  const beside = columns.map((): Box[] => [])
  for (const box of stacks.filter((one) => !isFirst(one)).flat()) {
    let best: { column: number; far: number } | null = null
    columns.forEach((column, index) => {
      for (const start of column) {
        const across = middle(box).x - middle(start).x
        if (across < size * 0.5 || across > size * 5) continue
        if (Math.abs(middle(box).y - middle(start).y) > size * 1.2) continue
        if (!best || across < best.far) best = { column: index, far: across }
      }
    })
    if (best) beside[(best as { column: number }).column]!.push(box)
  }

  return columns.flatMap((column, index) => {
    const rows: Row[] = column.map((box) => [box])
    const heights = column.map((box) => middle(box).y)
    // The second boxes, then the third ones.
    let rest = beside[index]!
    while (rest.length > 0) {
      const hasOneBefore = (box: Box) =>
        rest.some(
          (other) =>
            Math.abs(middle(other).y - middle(box).y) < size * 0.5 &&
            middle(box).x - middle(other).x > size * 0.5,
        )
      const next = rest
        .filter((box) => !hasOneBefore(box))
        .sort((a, b) => middle(a).y - middle(b).y)
        .slice(0, rows.length)
      pairInOrder(
        heights,
        next.map((box) => middle(box).y),
      ).forEach((row, i) => rows[row]!.push(next[i]!))
      rest = rest.filter((box) => !next.includes(box))
    }
    return rows
  })
}
