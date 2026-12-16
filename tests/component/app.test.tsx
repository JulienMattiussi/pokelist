import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { CatalogProvider } from '@/features/catalog'
import { navigate } from '@/lib/useHashPath'
import { fakeFetch } from '../support/catalog'

const open = (path: string) => {
  navigate(path)
  render(
    <CatalogProvider>
      <App />
    </CatalogProvider>,
  )
}

const box = (name: string) => screen.getByRole('checkbox', { name })

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
  // As recent browsers do.
  vi.stubGlobal('scrollTo', () => Promise.resolve())
  localStorage.clear()
  // The store lives as long as the page: told that another tab cleared it.
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
})

it('adds typed numbers to the owned cards, saves them, and undoes it', async () => {
  const user = userEvent.setup()
  open('/serie/sv03.5')
  await user.type(await screen.findByLabelText('Saisie rapide par numéro'), '25 26rx2 999')
  expect(screen.getByText(/Introuvable dans cette série : 999/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ajouter aux possédées' }))

  expect(screen.getByText('3 exemplaires ajoutés')).toBeVisible()
  expect(box('Raichu 026, Reverse, 2 exemplaires')).toBeChecked()
  expect(box('Raichu 026, Normale')).not.toBeChecked()
  expect(localStorage.getItem('pokelist.collection')).toContain('sv03.5-026')

  await user.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(box('Raichu 026, Reverse')).not.toBeChecked()
})

it('wants every missing version of a followed set, and of no other', async () => {
  const user = userEvent.setup()
  open('/serie/sv03.5')
  await user.click(await screen.findByRole('checkbox', { name: 'Pikachu 025, Normale' }))
  navigate('/recherchees')
  await screen.findByText(/Aucune série recherchée/)

  navigate('/serie/sv03.5')
  await user.click(
    await screen.findByRole('button', { name: 'Ajouter cette série aux recherchées' }),
  )
  navigate('/recherchees')
  await screen.findByRole('heading', { name: 'Cartes recherchées' })
  // 1 version owned out of 8: the 7 others are wanted.
  expect(screen.getByText('(7/8)')).toBeVisible()
  // The normal one is owned, the reverse is still to be found.
  expect(box('Pikachu 025, Normale')).toBeChecked()
  await user.click(box('Pikachu 025, Reverse'))
  expect(screen.queryByText('Pikachu')).toBeNull()
  expect(screen.getByText('Raichu')).toBeVisible()
  expect(screen.queryByText('Flamiaou')).toBeNull()
})

it('ticks and unticks on the checklist, but does not lose several copies', async () => {
  const user = userEvent.setup()
  open('/serie/sv03.5')
  await user.type(await screen.findByLabelText('Saisie rapide par numéro'), '26x2{Enter}')
  await user.click(screen.getByRole('button', { name: 'Checklist' }))
  await user.click(box('Pikachu 025, Reverse'))
  expect(box('Pikachu 025, Reverse')).toBeChecked()
  await user.click(box('Pikachu 025, Reverse'))
  expect(box('Pikachu 025, Reverse')).not.toBeChecked()

  await user.click(box('Raichu 026, Normale, 2 exemplaires'))
  const sheet = screen.getByRole('dialog')
  expect(within(sheet).getByLabelText('Exemplaires Normale')).toHaveTextContent('2')
})

it('finds both sets and cards from the first screen', async () => {
  const user = userEvent.setup()
  open('/')
  const field = await screen.findByLabelText('Chercher une série ou une carte')
  await user.type(field, 'raichu')
  expect(await screen.findByRole('button', { name: 'Ouvrir Raichu 026 151' })).toBeVisible()
  expect(screen.queryByRole('link', { name: /Platine/ })).toBeNull()
  await user.clear(field)
  await user.type(field, 'platine')
  expect(await screen.findByRole('link', { name: /Platine/ })).toBeVisible()
})

it('keeps the chosen view from one screen to the next', async () => {
  const user = userEvent.setup()
  open('/serie/sv03.5')
  await user.click(await screen.findByRole('checkbox', { name: 'Pikachu 025, Normale' }))
  navigate('/possedees')
  await screen.findByRole('heading', { name: 'Cartes possédées' })
  expect(screen.getByText('Pikachu')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Checklist' }))
  expect(screen.queryByText('Pikachu')).toBeNull()
  expect(box('Pikachu 025, Normale')).toBeChecked()

  navigate('/serie/sv03.5')
  await screen.findByRole('heading', { name: '151' })
  expect(screen.getByRole('button', { name: 'Checklist' })).toHaveAttribute('aria-pressed', 'true')
})

it('filters the cards of a set', async () => {
  const user = userEvent.setup()
  open('/serie/sv03.5')
  await user.click(await screen.findByRole('checkbox', { name: 'Dracaufeu-ex 006, Normale' }))
  await user.click(screen.getByRole('button', { name: 'Manquantes' }))
  expect(screen.queryByText('Dracaufeu-ex')).toBeNull()
  expect(screen.getByText('Raichu')).toBeVisible()
})

it('offers to retry when the catalogue cannot be downloaded', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('offline'))),
  )
  const user = userEvent.setup()
  open('/')
  await screen.findByText(/n'a pas pu être téléchargé/)
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
  await user.click(screen.getByRole('button', { name: 'Réessayer' }))
  expect(await screen.findByRole('link', { name: /151/ })).toBeVisible()
})

it('imports an export, and refuses another file', async () => {
  const user = userEvent.setup()
  open('/donnees')
  const pick = (content: string) =>
    user.upload(
      screen.getByLabelText('Fichier à importer'),
      new File([content], 'cards.json', { type: 'application/json' }),
    )
  await pick('{"hello":1}')
  expect(await screen.findByText(/n'est pas un export de Pokelist/)).toBeVisible()
  await pick(
    JSON.stringify({
      app: 'pokelist',
      version: 1,
      cards: { 'sv03.5-025': { owned: { standard: 4 }, wanted: false, updatedAt: 1 } },
    }),
  )
  expect(await screen.findByText(/importé et fusionné/)).toBeVisible()
  await user.click(within(screen.getByRole('navigation')).getByRole('link', { name: 'Possédées' }))
  await waitFor(() =>
    expect(
      screen.getByText(/^1 \/ \d+ versions possédées, \d+ cartes?, 4 exemplaires$/),
    ).toBeVisible(),
  )
})
