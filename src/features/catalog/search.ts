import { fold } from '@/lib/text'
import { resembles } from '@/lib/typos'
import { normalizeNumber, type Catalog } from './catalog'
import type { Card } from './types'

interface SearchResult {
  setIds: Set<string>
  cards: Card[]
  /** Nothing has the very words: these are the closest names. */
  approximate: boolean
}

type NameTest = (word: string, name: string) => boolean

const contains: NameTest = (word, name) => name.includes(word)

/** Sets and cards having every word: « pikachu », « 25/165 », « pikachu 25 », « evolution prismatique ». */
export function searchCatalog(catalog: Catalog, query: string): SearchResult {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const exact = find(catalog, words, contains)
  if (words.length === 0 || exact.cards.length > 0 || exact.setIds.size > 0) {
    return { ...exact, approximate: false }
  }
  // « mr mime »: what is too short to be recognized must not prevent finding the rest.
  const telling = words.filter((word) => word.length > 2 || /\d/.test(word))
  return { ...find(catalog, telling, resembles), approximate: true }
}

function find(
  { series, searchable, setsById }: Catalog,
  words: string[],
  matches: NameTest,
): Pick<SearchResult, 'setIds' | 'cards'> {
  if (words.length === 0) return { setIds: new Set(), cards: [] }
  const setIds = series.flatMap((one) =>
    one.sets
      .filter((set) => {
        const name = fold(`${one.name} ${set.name}`)
        return words.every((word) => matches(word, name))
      })
      .map(({ id }) => id),
  )
  const tests = words.map((word) => {
    const isNumber = numberTest(word)
    const isName = memoize((name: string) => matches(word, name))
    return (card: Card, name: string) =>
      isName(name) || isNumber(card, setsById.get(card.setId)?.official)
  })
  const cards = searchable
    .filter(({ card, name }) => tests.every((test) => test(card, name)))
    .map(({ card }) => card)
  return { setIds: new Set(setIds), cards }
}

/** As printed, the size of the set after the slash being optional. */
function numberTest(word: string): (card: Card, setSize: number | undefined) => boolean {
  const printed = /^([a-z]*\d+[a-z]?)(?:\/[a-z]*(\d+))?$/.exec(word)
  if (!printed) return () => false
  const number = normalizeNumber(printed[1]!)
  const size = printed[2] === undefined ? null : Number(printed[2])
  return (card, setSize) =>
    normalizeNumber(card.number) === number && (size === null || setSize === size)
}

/** Many cards share a name. */
function memoize(test: (name: string) => boolean): (name: string) => boolean {
  const known = new Map<string, boolean>()
  return (name) => {
    const result = known.get(name) ?? test(name)
    known.set(name, result)
    return result
  }
}
