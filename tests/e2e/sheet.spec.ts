import { expect, test } from '@playwright/test'
import { fakeCatalog } from './fakeCatalog'

test('reads a ticked sheet, corrected before it is added', async ({ page }) => {
  await fakeCatalog(page)
  await page.goto('/#/serie/sv03.5')
  await page.getByRole('button', { name: 'Autres actions' }).click()
  await page.getByRole('button', { name: 'Lire une feuille cochée' }).click()
  await expect(page.getByRole('button', { name: 'Imprimer la checklist' })).toBeHidden()

  // Five cards, the first one (Dracaufeu-ex) and the reverse of the third (Raichu) ticked.
  const drawing = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1448
    canvas.height = 2048
    const pen = canvas.getContext('2d')!
    pen.fillStyle = '#eee'
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.lineWidth = 3
    const sheet = [[true], [false, false], [false, true], [false], [false]]
    sheet.forEach((boxes, row) =>
      boxes.forEach((ticked, index) => {
        const [x, y] = [200 + index * 75, 300 + row * 60]
        pen.strokeRect(x, y, 36, 36)
        if (ticked) pen.stroke(new Path2D(`M${x + 9} ${y + 18}l8 8l14-16`))
      }),
    )
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  await page.getByLabel('Fichier : choisir une photo').setInputFiles({
    name: 'sheet.png',
    mimeType: 'image/png',
    buffer: Buffer.from(drawing, 'base64'),
  })

  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Toutes' }).click()
  await expect(sheet.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await expect(sheet.getByRole('checkbox', { name: 'Raichu 026, Reverse' })).toBeChecked()
  await sheet.getByRole('checkbox', { name: 'Voltorbe 100, Normale' }).click()
  await sheet.getByRole('button', { name: 'Ajouter 3 versions aux possédées' }).click()
  await expect(sheet.getByText('3 versions ajoutées')).toBeVisible()
  await sheet.getByRole('button', { name: 'Fermer' }).click()
  await expect(page.getByText(/^3 \/ \d+ versions possédées/)).toBeVisible()
})
