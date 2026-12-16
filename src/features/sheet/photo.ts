import type { Photo } from './boxes'
import type { Row } from './rows'

/** The longest side of the photo once scaled: a box is then about 35 pixels wide. */
const PHOTO_SIZE = 2048

export interface Sheet {
  rows: Row[]
  /** The photo in which the boxes are placed; its address is to be revoked. */
  url: string
  width: number
  height: number
}

function findInWorker(photo: Photo): Promise<Row[]> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  return new Promise<Row[]>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Row[]>) => resolve(data)
    worker.onerror = () => reject(new Error('Sheet worker failed'))
    worker.postMessage(photo, [photo.data.buffer])
  }).finally(() => worker.terminate())
}

/** Reads a photo of a ticked sheet, on this device: nothing is sent anywhere. */
export async function readSheet(file: Blob): Promise<Sheet> {
  const bitmap = await createImageBitmap(file)
  const scale = PHOTO_SIZE / Math.max(bitmap.width, bitmap.height)
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No canvas')
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const { data } = context.getImageData(0, 0, width, height)
  const rows = await findInWorker({ data: data as Uint8ClampedArray<ArrayBuffer>, width, height })
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!blob) throw new Error('No picture')
  return { rows, url: URL.createObjectURL(blob), width, height }
}
