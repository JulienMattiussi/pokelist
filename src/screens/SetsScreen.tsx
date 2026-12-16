import { useDeferredValue, useMemo, useState } from 'react'
import { CardGrid } from '@/components/CardGrid'
import { SetLink } from '@/components/SetLink'
import { TextField } from '@/components/TextField'
import { searchCatalog, useCatalog, type CardSet } from '@/features/catalog'
import { countVersions, useCollection } from '@/features/collection'

const MAX_CARDS = 100

/** Every set and, once something is typed, the sets and the cards of that name. */
export function SetsScreen() {
  const catalog = useCatalog()
  const { series, cardsBySet } = catalog
  const collection = useCollection()
  const [query, setQuery] = useState('')
  const searched = useDeferredValue(query.trim())
  const found = useMemo(() => searchCatalog(catalog, searched), [catalog, searched])

  const progress = useMemo(
    () =>
      new Map(
        [...cardsBySet].map(([id, cards]) => [id, countVersions(cards, collection)] as const),
      ),
    [cardsBySet, collection],
  )

  const isFollowed = ({ id }: CardSet) => collection.sets[id]?.followed ?? false
  const groups = [
    {
      id: 'followed',
      name: 'Séries recherchées',
      sets: series.flatMap(({ sets }) => sets).filter(isFollowed),
    },
    // Not twice on the screen.
    ...series.map((one) => ({ ...one, sets: one.sets.filter((set) => !isFollowed(set)) })),
  ]
    .map((group) => ({
      ...group,
      sets: group.sets.filter(({ id }) => searched === '' || found.setIds.has(id)),
    }))
    .filter(({ sets }) => sets.length > 0)

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl">Séries</h1>
      <TextField
        label="Chercher une série ou une carte"
        type="search"
        placeholder="151, Pikachu, 25/165..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {searched !== '' && groups.length === 0 && found.cards.length === 0 && (
        <p role="status">Aucune série ni carte ne porte ce nom.</p>
      )}
      {found.approximate && (groups.length > 0 || found.cards.length > 0) && (
        <p role="status">Rien ne porte exactement ce nom : voici les plus proches.</p>
      )}
      {groups.map(({ id, name, sets }) => (
        <section key={id} className="grid gap-3">
          <h2 className="text-xl">{name}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sets.map((set) => (
              <SetLink
                key={set.id}
                set={set}
                {...(progress.get(set.id) ?? { owned: 0, total: 0 })}
              />
            ))}
          </ul>
        </section>
      ))}
      {found.cards.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xl">
            Cartes{' '}
            <span className="font-sans text-base tracking-normal text-muted tabular-nums">
              ({found.cards.length})
            </span>
          </h2>
          {found.cards.length > MAX_CARDS && (
            <p className="text-muted">
              Les {MAX_CARDS} plus récentes. Ajoute un mot ou un numéro pour préciser.
            </p>
          )}
          <CardGrid cards={found.cards.slice(0, MAX_CARDS)} showSet />
        </section>
      )}
    </div>
  )
}
