import { useState } from 'react'
import { Button } from '@/components/Button'
import { CardGrid } from '@/components/CardGrid'
import { CardsTitle } from '@/components/CardsTitle'
import { Checklist } from '@/components/Checklist'
import { Choice } from '@/components/Choice'
import { CAMERA, PRINTER } from '@/components/drawings'
import { Menu } from '@/components/Menu'
import { QuickEntryForm } from '@/components/QuickEntryForm'
import { SheetReader } from '@/components/SheetReader'
import { VersionCount } from '@/components/VersionCount'
import { useCatalog, type Card } from '@/features/catalog'
import { countOwned, followSet, missingVariants, useCollection } from '@/features/collection'
import { PrintedChecklist } from '@/features/print/PrintedChecklist'
import { href } from '@/lib/useHashPath'
import { useView } from '@/lib/useView'
import { paths } from '@/paths'

const FILTERS = { all: 'Toutes', owned: 'Possédées', missing: 'Manquantes' }

const NO_CARDS: Card[] = []

export function SetScreen({ setId }: { setId: string }) {
  const { setsById, cardsBySet } = useCatalog()
  const collection = useCollection()
  const [view, setView] = useView()
  const [reading, setReading] = useState(false)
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
  const shown = cards.filter((card) => {
    const entry = collection.cards[card.id]
    if (filter === 'owned') return countOwned(entry) > 0
    return filter === 'all' || missingVariants(card, entry).length > 0
  })
  return (
    <>
      <PrintedChecklist set={set} cards={cards} />
      <div className="grid grid-cols-1 gap-5 print:hidden">
        <div>
          <a
            className="inline-grid min-h-11 items-center font-bold text-owned"
            href={href(paths.sets)}
          >
            ← Séries
          </a>
          <CardsTitle title={set.name} view={view} onViewChange={setView}>
            <Menu
              label="Autres actions"
              items={[
                {
                  label: 'Lire une feuille cochée',
                  drawing: CAMERA,
                  onClick: () => setReading(true),
                },
                {
                  label: 'Imprimer la checklist',
                  drawing: PRINTER,
                  onClick: () => window.print(),
                },
              ]}
            />
          </CardsTitle>
          <p className="text-muted tabular-nums">
            <VersionCount cards={cards} />
          </p>
        </div>
        <Button
          look={followed ? 'secondary' : 'primary'}
          className="justify-self-start"
          onClick={() => followSet(setId, !followed)}
        >
          {followed ? 'Ne plus rechercher cette série' : 'Ajouter cette série aux recherchées'}
        </Button>
        <QuickEntryForm cards={cards} />
        {reading && <SheetReader set={set} cards={cards} onClose={() => setReading(false)} />}
        <Choice label="Filtrer les cartes" options={FILTERS} value={filter} onChange={setFilter} />
        {view === 'checklist' && (
          <p className="text-sm text-muted">
            <b className="text-ink">N</b> : normale (<b className="text-rare">N</b> si la carte est
            rare), <b className="text-owned">R</b> : reverse, <b className="text-holo">H</b> : holo.
            Case pleine : possédée. Case vide : manquante.
          </p>
        )}
        {shown.length === 0 && <p className="text-muted">Aucune carte avec ce filtre.</p>}
        {view === 'pictures' ? <CardGrid cards={shown} dimMissing /> : <Checklist cards={shown} />}
      </div>
    </>
  )
}
