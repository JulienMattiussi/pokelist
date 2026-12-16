import { expect, test } from '@playwright/test'
import { answerTcgdex } from '../support/catalog'

test('owns a card, keeps it and the catalogue after a reload without network', async ({ page }) => {
  await page.route('https://api.tcgdex.net/**', (route) => {
    const json = answerTcgdex(route.request().url())
    return json === undefined ? route.fulfill({ status: 404 }) : route.fulfill({ json })
  })
  await page.route('https://assets.tcgdex.net/**', (route) => route.abort())

  await page.goto('/')
  await page.getByRole('link', { name: /^151/ }).click()
  await page.getByRole('button', { name: 'Ouvrir Pikachu 025' }).click()
  const sheet = page.getByRole('dialog')
  // Not printed in holo: not offered.
  await expect(sheet.getByText('Holo')).toBeHidden()
  await sheet.getByRole('button', { name: 'Ajouter un exemplaire Reverse' }).click()
  await sheet.getByRole('button', { name: 'Fermer' }).click()
  await expect(sheet).toBeHidden()

  await page.route('https://api.tcgdex.net/**', (route) => route.abort())
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Pikachu 025, Reverse' })).toBeChecked()
  await page.getByRole('button', { name: 'Checklist', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Pikachu 025, Reverse' })).toBeChecked()
  await page.getByRole('button', { name: 'Images' }).click()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)

  // On paper: the list alone, without the screen around it.
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('✓')).toHaveCount(1)
  await expect(page.getByText('✓')).toBeVisible()
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(page.getByLabel('Saisie rapide par numéro')).toBeHidden()
})
