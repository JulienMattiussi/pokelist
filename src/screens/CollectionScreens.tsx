import { CardGrid } from '@/components/CardGrid'
import { CardsTitle } from '@/components/CardsTitle'
import { Checklist } from '@/components/Checklist'
import { VersionCount } from '@/components/VersionCount'
import { useCatalog, type Card } from '@/features/catalog'
import { countOwned, countVersions, missingVariants, useCollection } from '@/features/collection'
import { plural } from '@/lib/text'
import { href } from '@/lib/useHashPath'
import { useView, type View } from '@/lib/useView'
import { paths } from '@/paths'

export function OwnedScreen() {
  const [view, setView] = useView()
  const { cardsById, cardsBySet } = useCatalog()
  const { cards: entries } = useCollection()
  const owned = Object.values(entries).filter((entry) => countOwned(entry) > 0)
  const versions = owned.reduce((sum, entry) => sum + Object.keys(entry.owned).length, 0)
  const copies = owned.reduce((sum, entry) => sum + countOwned(entry), 0)
  const unknown = Object.entries(entries).filter(
    ([id, entry]) => countOwned(entry) > 0 && !cardsById.has(id),
  ).length
  // Out of the sets shown below, not of the whole catalogue: the sum of their counts.
  const started = [...cardsBySet.values()]
    .filter((cards) => cards.some(({ id }) => countOwned(entries[id]) > 0))
    .flat()
  return (
    <div className="grid gap-6">
      <div>
        <CardsTitle title="Cartes possédées" view={view} onViewChange={setView} />
        <p className="text-muted tabular-nums">
          {owned.length === 0 ? (
            'Aucune carte pour le moment : ouvre une série et coche tes cartes.'
          ) : (
            <>
              <VersionCount cards={started} />
              {copies > versions && `, ${plural(copies, 'exemplaire')}`}
            </>
          )}
        </p>
      </div>
      {unknown > 0 && (
        <p className="text-muted">
          {plural(unknown, 'carte absente', 'cartes absentes')} du catalogue actuel : conservée dans
          tes données, mais pas affichée ici.
        </p>
      )}
      <CardsBySet view={view} counted="owned" keeps={({ id }) => countOwned(entries[id]) > 0} />
    </div>
  )
}

export function WantedScreen() {
  const [view, setView] = useView()
  const { cardsBySet } = useCatalog()
  const { cards: entries, sets } = useCollection()
  const isWanted = (card: Card) =>
    (sets[card.setId]?.followed ?? false) && missingVariants(card, entries[card.id]).length > 0
  const followed = Object.keys(sets).filter((id) => sets[id]?.followed)
  const versions = followed
    .flatMap((id) => cardsBySet.get(id) ?? [])
    .reduce((sum, card) => sum + missingVariants(card, entries[card.id]).length, 0)
  return (
    <div className="grid gap-6">
      <div>
        <CardsTitle title="Cartes recherchées" view={view} onViewChange={setView} />
        <p className="text-muted">
          {followed.length === 0
            ? 'Aucune série recherchée : ouvre une série et choisis « Ajouter cette série aux recherchées ».'
            : `${plural(versions, 'version manquante', 'versions manquantes')} dans ${plural(followed.length, 'série recherchée', 'séries recherchées')}.`}
        </p>
      </div>
      <CardsBySet view={view} counted="missing" keeps={isWanted} />
    </div>
  )
}

interface CardsBySetProps {
  view: View
  keeps: (card: Card) => boolean
  /** In versions, out of all those of the set: owned and missing add up to it. */
  counted: 'owned' | 'missing'
}

function CardsBySet({ view, keeps, counted }: CardsBySetProps) {
  const { series, cardsBySet } = useCatalog()
  const collection = useCollection()
  const countOf = (setId: string) => {
    const { owned, total } = countVersions(cardsBySet.get(setId) ?? [], collection)
    return `${counted === 'owned' ? owned : total - owned}/${total}`
  }
  return series
    .flatMap(({ sets }) => sets)
    .map((set) => ({ set, cards: (cardsBySet.get(set.id) ?? []).filter(keeps) }))
    .filter(({ cards }) => cards.length > 0)
    .map(({ set, cards }) => (
      // Off-screen sets are not laid out: a collection can hold thousands of cards.
      <section
        key={set.id}
        className="grid gap-3 [contain-intrinsic-size:auto_20rem] [content-visibility:auto]"
      >
        <h2 className="text-xl">
          <a className="hover:underline" href={href(paths.set(set.id))}>
            {set.name}
          </a>{' '}
          <span className="font-sans text-base tracking-normal text-muted tabular-nums">
            ({countOf(set.id)})
          </span>
        </h2>
        {view === 'pictures' ? <CardGrid cards={cards} /> : <Checklist cards={cards} />}
      </section>
    ))
}
