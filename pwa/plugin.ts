import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Never needed by the app itself: some alphabets and font formats, the picture of shared links. */
const LEFT_OUT = /^og\.jpg$|\.woff$|-(cyrillic|cyrillic-ext|vietnamese|latin-ext)-/

/** Writes the service worker next to the build, with the list of what it has to keep. */
export function serviceWorker(): Plugin {
  let outDir = ''
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js' && !LEFT_OUT.test(entry.name))
        .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length + 1))
        .sort()
      const source = readFileSync(join(import.meta.dirname, 'sw.js'), 'utf8')
      const version = createHash('sha256').update(source)
      files.forEach((file) => version.update(file).update(readFileSync(join(outDir, file))))
      writeFileSync(
        join(outDir, 'sw.js'),
        source
          .replace('__VERSION__', version.digest('hex').slice(0, 12))
          .replace('__FILES__', JSON.stringify(files)),
      )
    },
  }
}
