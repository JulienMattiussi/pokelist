import type { Page } from '@playwright/test'
import { answerTcgdex } from '../support/catalog'

export async function fakeCatalog(page: Page): Promise<void> {
  await page.route('https://api.tcgdex.net/**', (route) => {
    const json = answerTcgdex(route.request().url())
    return json === undefined ? route.fulfill({ status: 404 }) : route.fulfill({ json })
  })
  await page.route('https://assets.tcgdex.net/**', (route) => route.abort())
}
