import type { Card, CardSet, CatalogData, Series, Variant } from './types'

const API = 'https://api.tcgdex.net/v2'

/** Cards of the mobile game Pokémon Pocket: they do not exist on paper. */
const DIGITAL_SERIES = 'tcgp'

interface ApiCard {
  id: string
  localId: string
  name: string
  image?: string
}

interface ApiSet {
  id: string
  name: string
  logo?: string
  cardCount: { official: number; total: number }
}

interface ApiSeries {
  id: string
  name: string
  releaseDate?: string
  sets: ApiSet[]
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API}/${path}`)
  if (!response.ok) throw new Error(`TCGdex ${path}: ${response.status}`)
  return (await response.json()) as T
}

/**
 * The lists leave out versions and rarities, but can be filtered on them: a
 * few more lists rather than one request per card.
 */
async function getIds(filter: string): Promise<Set<string>> {
  return new Set((await get<ApiCard[]>(`fr/cards?${filter}`)).map(({ id }) => id))
}

function variantsOf(printed: { normal: boolean; reverse: boolean; holo: boolean }): Variant[] {
  const variants: Variant[] = []
  // Unknown everywhere: it exists all the same.
  if (printed.normal || printed.holo || !printed.reverse) variants.push('standard')
  if (printed.reverse) variants.push('reverse')
  if (printed.normal && printed.holo) variants.push('holo')
  return variants
}

const setIdOf = (cardId: string) => cardId.slice(0, cardId.lastIndexOf('-'))

const toSet = ({ id, name, logo, cardCount }: ApiSet): CardSet => ({
  id,
  name,
  logo,
  official: cardCount.official,
})

/** The whole French catalogue, with the English picture of the cards that have no French one. */
export async function downloadCatalog(): Promise<CatalogData> {
  const [seriesList, french, normal, reverse, holo, common, english] = await Promise.all([
    get<{ id: string }[]>('fr/series'),
    get<ApiCard[]>('fr/cards'),
    getIds('variants.normal=true'),
    getIds('variants.reverse=true'),
    getIds('variants.holo=true'),
    // Matches « Peu Commune » too.
    getIds('rarity=Commune'),
    // Only for missing pictures: not worth failing for.
    get<ApiCard[]>('en/cards').catch(() => []),
  ])
  const series = await Promise.all(seriesList.map(({ id }) => get<ApiSeries>(`fr/series/${id}`)))
  await attachOrphanSets(series, french)

  const digital = new Set(
    series.find(({ id }) => id === DIGITAL_SERIES)?.sets.map(({ id }) => id) ?? [],
  )
  const englishImages = new Map(english.map(({ id, image }) => [id, image]))
  const cards = french
    .map(({ id, localId, name, image }): Card => ({
      id,
      setId: setIdOf(id),
      number: localId,
      name,
      image: image ?? englishImages.get(id),
      variants: variantsOf({
        normal: normal.has(id),
        reverse: reverse.has(id),
        holo: holo.has(id),
      }),
      rare: !common.has(id),
    }))
    .filter(({ setId }) => !digital.has(setId))

  const withCards = new Set(cards.map(({ setId }) => setId))
  return {
    fetchedAt: Date.now(),
    cards,
    series: series
      .filter(({ id }) => id !== DIGITAL_SERIES)
      .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
      .map(({ id, name, sets }): Series => ({
        id,
        name,
        sets: sets
          .filter((set) => withCards.has(set.id))
          .map(toSet)
          .reverse(),
      }))
      .filter(({ sets }) => sets.length > 0),
  }
}

/** TCGdex forgets a few sets in their series (pl4, Arceus): asked for one by one. */
async function attachOrphanSets(series: ApiSeries[], cards: ApiCard[]): Promise<void> {
  const known = new Set(series.flatMap(({ sets }) => sets.map(({ id }) => id)))
  const orphans = new Set(cards.map(({ id }) => setIdOf(id)).filter((id) => !known.has(id)))
  await Promise.all(
    [...orphans].map(async (id) => {
      type LoneSet = ApiSet & { serie: { id: string } }
      // Missing in French too, although its cards are there.
      const set = await get<LoneSet>(`fr/sets/${id}`)
        .catch(() => get<LoneSet>(`en/sets/${id}`))
        .catch(() => null)
      series.find((candidate) => candidate.id === set?.serie.id)?.sets.push(set!)
    }),
  )
}

export function cardImage(card: Card, quality: 'low' | 'high'): string | undefined {
  return card.image && `${card.image}/${quality}.webp`
}

export function setLogo(set: CardSet): string | undefined {
  return set.logo && `${set.logo}.webp`
}
