import { findBoxes, type Photo } from './boxes'
import { findRows } from './rows'

/** Away from the page, which would freeze for a few seconds on a phone. */
self.onmessage = ({ data }: MessageEvent<Photo>) => {
  self.postMessage(findRows(findBoxes(data)))
}
