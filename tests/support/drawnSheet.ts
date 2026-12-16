import type { Photo } from '@/features/sheet/boxes'

/** A row of the drawn sheet: its boxes, ticked or not, and where it is. */
export interface DrawnRow {
  x: number
  y: number
  boxes: boolean[]
}

const BOX = 36
const PEN = 3

/** White paper, with boxes and ticks of dark ink. */
export function drawSheet(rows: DrawnRow[], width = 700, height = 1000): Photo {
  const data = new Uint8ClampedArray(width * height * 4).fill(235)
  const dot = (x: number, y: number) => {
    for (let dy = 0; dy < PEN; dy++) {
      for (let dx = 0; dx < PEN; dx++) data.set([30, 30, 60], ((y + dy) * width + x + dx) * 4)
    }
  }
  for (const { x, y, boxes } of rows) {
    boxes.forEach((ticked, index) => {
      const left = x + index * 75
      for (let i = 0; i <= BOX; i++) {
        dot(left + i, y)
        dot(left + i, y + BOX)
        dot(left, y + i)
        dot(left + BOX, y + i)
      }
      if (!ticked) return
      for (let i = 0; i < 8; i++) dot(left + 9 + i, y + 18 + i)
      for (let i = 0; i < 16; i++) dot(left + 17 + i, y + 26 - i)
    })
  }
  return { data, width, height }
}
