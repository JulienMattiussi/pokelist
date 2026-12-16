import { expect, test } from '@playwright/test'
import { FakeGoogle } from '../support/google'
import { fakeCatalog } from './fakeCatalog'

test('signs in, sends its cards to Drive, signs out', async ({ page }) => {
  const google = new FakeGoogle()
  await fakeCatalog(page)
  await page.route(/\/api\/auth\/(token|logout)|googleapis\.com/, async (route) => {
    const request = route.request()
    const answer = google.answer(request.url(), request.method(), request.postData() ?? '')
    await route.fulfill({ status: answer.status, body: await answer.text() })
  })
  // Google's pages and our callback, in one jump.
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ status: 302, headers: { location: '/?auth=ok' } }),
  )

  await page.goto('/#/serie/sv03.5')
  await page.getByRole('checkbox', { name: 'Pikachu 025, Reverse' }).click()
  await page.getByRole('link', { name: 'Se connecter' }).click()
  await page.getByRole('button', { name: 'Se connecter avec Google' }).click()

  await page.getByRole('link', { name: 'À jour' }).click()
  await expect(page).not.toHaveURL(/auth=/)
  await expect(page.getByText('ash@example.com')).toBeVisible()
  expect([...google.files.values()].join()).toContain('sv03.5-025')

  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})
