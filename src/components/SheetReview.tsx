import { useMemo, useState } from 'react'
import type { Card, Variant } from '@/features/catalog'
import { addToOwned, useCollection } from '@/features/collection'
import { matchCards, type Correction, type Line, type Sheet } from '@/features/sheet'
import { plural } from '@/lib/text'
import { Button } from './Button'
import { Choice } from './Choice'
import { SheetLine } from './SheetLine'

const FILTERS = { doubtful: 'À vérifier', ticked: 'Cochées', all: 'Toutes' }

interface Props {
  sheet: Sheet
  /** Of the set, in the order of a printed list. */
  cards: Card[]
  onAdded: (count: number, undo: () => void) => void
}

/** What was read, next to the photo, to be corrected before anything is added. */
export function SheetReview({ sheet, cards, onAdded }: Props) {
  const { cards: entries } = useCollection()
  const [corrections, setCorrections] = useState<Record<number, Correction>>({})
  /** What the user ticked or not, over what was read: by row and version. */
  const [ticks, setTicks] = useState<Record<string, boolean>>({})
  const lines = useMemo(
    () => matchCards(sheet.rows, cards, corrections),
    [sheet, cards, corrections],
  )
  const kept = sheet.rows.filter((_, index) => !corrections[index]?.ignored).length
  const doubtful = lines.filter((line) => line.doubtful).length
  const [filter, setFilter] = useState<keyof typeof FILTERS>(
    doubtful > 0 && kept === cards.length ? 'doubtful' : 'all',
  )

  const isTicked = ({ index, ticked }: Line, variant: Variant) =>
    ticks[`${index}:${variant}`] ?? ticked.includes(variant)
  const ticked = lines.flatMap((line) =>
    line.card.variants
      .filter((variant) => isTicked(line, variant))
      .map((variant) => ({ card: line.card, variant, copies: 1 })),
  )
  // A tick means "I have it": no second copy of what is already owned.
  const added = ticked.filter(({ card, variant }) => !entries[card.id]?.owned[variant])
  const shown = lines.filter(
    (line) =>
      filter === 'all' ||
      (filter === 'doubtful'
        ? line.doubtful
        : line.card.variants.some((variant) => isTicked(line, variant))),
  )

  const correct = (index: number, { shift = 0, ignored }: Correction) =>
    setCorrections((before) => ({
      ...before,
      [index]: { shift: (before[index]?.shift ?? 0) + shift, ignored },
    }))

  return (
    <>
      <p>
        {plural(ticked.length, 'version cochée', 'versions cochées')}
        {ticked.length > added.length &&
          `, dont ${ticked.length - added.length} déjà en ta possession`}
        . Compare avec ta feuille, et touche une case pour la corriger.
      </p>
      {kept !== cards.length && (
        <p role="alert" className="rounded-xl border-2 border-danger p-3 text-danger">
          {plural(kept, 'ligne lue', 'lignes lues')} pour {plural(cards.length, 'carte')}. Cherche
          la première ligne où le numéro de la photo n'est plus celui de droite, et touche-la pour
          corriger la suite.
        </p>
      )}
      <Choice label="Filtrer les lignes" options={FILTERS} value={filter} onChange={setFilter} />
      {shown.length === 0 && <p className="text-muted">Aucune ligne avec ce filtre.</p>}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {shown.map((line) => (
          <SheetLine
            key={line.index}
            sheet={sheet}
            line={line}
            isTicked={(variant) => isTicked(line, variant)}
            onTick={(variant, value) =>
              setTicks((before) => ({ ...before, [`${line.index}:${variant}`]: value }))
            }
            onCorrect={(correction) => correct(line.index, correction)}
          />
        ))}
      </ul>
      <div className="sticky bottom-0 -mx-4 -mb-4 border-t-2 border-line bg-surface p-4">
        <Button
          className="w-full"
          disabled={added.length === 0}
          onClick={() => onAdded(added.length, addToOwned(added))}
        >
          {added.length === 0
            ? 'Rien de nouveau à ajouter'
            : `Ajouter ${plural(added.length, 'version', 'versions')} aux possédées`}
        </Button>
      </div>
    </>
  )
}
