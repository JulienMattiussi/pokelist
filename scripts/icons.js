// Draws every PNG icon from public/favicon.svg: `make icons`, once the drawing changes.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync('public/favicon.svg').toString('base64')

/** `background`: up to the edges, for the systems that cut the icon to their own shape. */
const ICONS = [
  { path: 'public/icons/192.png', size: 192 },
  { path: 'public/icons/512.png', size: 512 },
  { path: 'public/icons/maskable-512.png', size: 512, background: '#d6efff', scale: 0.66 },
  { path: 'public/icons/apple-180.png', size: 180, background: '#d6efff', scale: 0.8 },
  { path: 'docs/google-logo.png', size: 120 },
]

const browser = await chromium.launch()
for (const { path, size, background = 'transparent', scale = 1 } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${background}">
      <img style="width:${scale * 100}vw" src="data:image/svg+xml;base64,${svg}">`,
  )
  await page.screenshot({ path, omitBackground: true })
  await page.close()
}
await browser.close()
