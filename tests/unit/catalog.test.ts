import { beforeEach, describe, expect, it, vi } from 'vitest'
import { indexCatalog, normalizeNumber } from '@/features/catalog/catalog'
import { searchCatalog } from '@/features/catalog/search'
import { downloadCatalog } from '@/features/catalog/tcgdex'
import { fakeFetch } from '../support/catalog'

beforeEach(() => vi.stubGlobal('fetch', vi.fn(fakeFetch)))

describe('downloadCatalog', () => {
  it('lists the paper series, most recent first', async () => {
    const { series, cards } = await downloadCatalog()
    expect(series.map(({ name }) => name)).toEqual(['Écarlate et Violet', 'Platine'])
    expect(series[0]!.sets.map(({ name }) => name)).toEqual(['151', 'Écarlate et Violet'])
    expect(cards.some(({ setId }) => setId === 'A1')).toBe(false)
  })

  it('puts a set missing from its series back in', async () => {
    const { series } = await downloadCatalog()
    expect(series[1]!.sets.map(({ id }) => id)).toEqual(['pl4', 'pl1'])
  })

  it('takes the English picture when there is no French one', async () => {
    const { cards } = await downloadCatalog()
    const image = (id: string) => cards.find((card) => card.id === id)?.image
    expect(image('pl1-1')).toContain('/en/')
    expect(image('sv03.5-025')).toContain('/fr/')
    expect(image('pl4-AR1')).toBeUndefined()
  })

  it('tells the versions of each card, and the rare ones', async () => {
    const { cards } = await downloadCatalog()
    const card = (id: string) => cards.find((one) => one.id === id)
    expect(card('sv03.5-025')).toMatchObject({ variants: ['standard', 'reverse'], rare: false })
    // Only holographic: that is how it usually comes.
    expect(card('sv03.5-006')).toMatchObject({ variants: ['standard'], rare: true })
    expect(card('sv03.5-026')?.variants).toEqual(['standard', 'reverse', 'holo'])
    expect(card('pl1-1')?.variants).toEqual(['reverse'])
    expect(card('pl4-AR1')?.variants).toEqual(['standard'])
  })

  it('fails rather than caching half a catalogue', async () => {
    vi.stubGlobal('fetch', (url: string) =>
      url.endsWith('series/sv') ? Promise.reject(new Error('offline')) : fakeFetch(url),
    )
    await expect(downloadCatalog()).rejects.toThrow()
  })
})

describe('normalizeNumber', () => {
  it.each([
    ['025', '25'],
    ['100', '100'],
    ['1001', '1001'],
    ['tg01', 'TG1'],
    ['SWSH010', 'SWSH10'],
    ['0', '0'],
  ])('%s is %s', (printed, normal) => expect(normalizeNumber(printed)).toBe(normal))
})

describe('searchCatalog', () => {
  const search = async (query: string) => {
    const result = searchCatalog(indexCatalog(await downloadCatalog()), query)
    return { ...result, cards: result.cards.map(({ id }) => id), setIds: [...result.setIds] }
  }

  it('finds cards by name, whatever the accents', async () => {
    expect((await search('etourvol')).cards).toEqual(['pl1-1'])
  })
  it('finds cards by number, in every set or in the one of that size', async () => {
    expect((await search('25')).cards).toEqual(['sv03.5-025', 'sv01-025'])
    expect((await search('025/165')).cards).toEqual(['sv03.5-025'])
    expect((await search('flam 25')).cards).toEqual(['sv01-025'])
  })
  it('finds sets by their words, or those of their series', async () => {
    expect((await search('violet 151')).setIds).toEqual(['sv03.5'])
  })
  it.each(['picachu', 'pikahcu', 'pikchu', 'pikaachu', 'mr picachu'])(
    'forgives a typo: %s',
    async (typed) => {
      expect(await search(typed)).toMatchObject({ cards: ['sv03.5-025'], approximate: true })
    },
  )
  it('does not guess from a short word, nor when something matches', async () => {
    expect((await search('pixa')).cards).toEqual([])
    expect((await search('pikachu')).approximate).toBe(false)
  })
  it('finds nothing for nothing', async () => {
    expect(await search('  ')).toEqual({ cards: [], setIds: [], approximate: false })
  })
})
