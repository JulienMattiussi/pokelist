import { expect, test } from '@playwright/test'
import { fakeCatalog } from './fakeCatalog'

test.use({ serviceWorkers: 'allow' })

test('opens without network once visited', async ({ page, context }) => {
  await fakeCatalog(page)
  await page.goto('/')
  await expect(page.getByRole('link', { name: /^151/ })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)

  await context.setOffline(true)
  await page.goto('/?auth=ok')
  await expect(page.getByRole('link', { name: /^151/ })).toBeVisible()
  await page.getByRole('link', { name: 'Confidentialité' }).click()
  await expect(page.getByRole('heading', { name: 'Confidentialité' })).toBeVisible()
})
