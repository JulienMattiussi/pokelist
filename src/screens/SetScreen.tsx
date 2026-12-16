import { useState } from 'react'
import { Button } from '@/components/Button'
import { CardGrid } from '@/components/CardGrid'
import { Checklist } from '@/components/Checklist'
import { Choice } from '@/components/Choice'
import { QuickEntryForm } from '@/components/QuickEntryForm'
import { useCatalog, type Card } from '@/features/catalog'
import {
  countOwned,
  countVersions,
  followSet,
  missingVariants,
  useCollection,
} from '@/features/collection'
import { PrintedChecklist } from '@/features/print/PrintedChecklist'
import { readJson, writeJson } from '@/lib/storage'
import { plural } from '@/lib/text'
import { href } from '@/lib/useHashPath'
import { paths } from '@/paths'

const VIEWS = { pictures: 'Images', checklist: 'Checklist' }
const FILTERS = { all: 'Toutes', owned: 'Possédées', missing: 'Manquantes' }
type View = keyof typeof VIEWS

/** The last chosen view, for every set. */
const VIEW_KEY = 'pokelist.view'
const NO_CARDS: Card[] = []

export function SetScreen({ setId }: { setId: string }) {
  const { setsById, cardsBySet } = useCatalog()
  const collection = useCollection()
  const [view, setView] = useState<View>(() =>
    readJson(VIEW_KEY) === 'checklist' ? 'checklist' : 'pictures',
  )
  const [filter, setFilter] = useState<keyof typeof FILTERS>('all')
  const set = setsById.get(setId)
  const cards = cardsBySet.get(setId) ?? NO_CARDS

  if (!set) {
    return (
      <p>
        Cette série n'existe pas.{' '}
        <a className="text-owned underline" href={href(paths.sets)}>
          Voir toutes les séries
        </a>
      </p>
    )
  }

  const followed = collection.sets[setId]?.followed ?? false
  const { owned, total } = countVersions(cards, collection)
  const shown = cards.filter((card) => {
    const entry = collection.cards[card.id]
    if (filter === 'owned') return countOwned(entry) > 0
    return filter === 'all' || missingVariants(card, entry).length > 0
  })
  return (
    <>
      <PrintedChecklist set={set} cards={cards} />
      <div className="grid gap-5 print:hidden">
        <div>
          <a
            className="inline-grid min-h-11 items-center font-bold text-owned"
            href={href(paths.sets)}
          >
            ← Séries
          </a>
          <h1 className="text-3xl">{set.name}</h1>
          <p className="text-muted tabular-nums">
            {owned} / {total} versions possédées, {plural(cards.length, 'carte')}
          </p>
        </div>
        <div className="grid justify-items-start gap-2">
          <Button
            look={followed ? 'secondary' : 'primary'}
            onClick={() => followSet(setId, !followed)}
          >
            {followed ? 'Ne plus rechercher cette série' : 'Rechercher cette série'}
          </Button>
          <p className="text-sm text-muted">
            {followed
              ? 'Série recherchée : tout ce qui manque ici est dans tes recherchées.'
              : 'Série ignorée : ce qui manque ici ne va pas dans tes recherchées.'}
          </p>
        </div>
        <QuickEntryForm cards={cards} />
        <div className="flex flex-wrap justify-between gap-3">
          <Choice
            label="Affichage"
            options={VIEWS}
            value={view}
            onChange={(next) => {
              setView(next)
              writeJson(VIEW_KEY, next)
            }}
          />
          <Choice
            label="Filtrer les cartes"
            options={FILTERS}
            value={filter}
            onChange={setFilter}
          />
        </div>
        <Button look="secondary" className="justify-self-start" onClick={() => window.print()}>
          Imprimer la checklist
        </Button>
        <p className="text-sm text-muted">
          <b className="text-ink">N</b> : normale (<b className="text-rare">N</b> si la carte est
          rare), <b className="text-owned">R</b> : reverse, <b className="text-holo">H</b> : holo.
          Case pleine : possédée. Case vide : manquante.
        </p>
        {shown.length === 0 && <p className="text-muted">Aucune carte avec ce filtre.</p>}
        {view === 'pictures' ? <CardGrid cards={shown} dimMissing /> : <Checklist cards={shown} />}
      </div>
    </>
  )
}
