import { useState } from 'react'
import type { Card } from '@/features/catalog'
import { CardSheet } from './CardSheet'
import { VariantBoxes } from './VariantBoxes'

/** As on paper: numbers in columns, read downwards, and their boxes. */
export function Checklist({ cards }: { cards: Card[] }) {
  const [opened, setOpened] = useState<Card | null>(null)
  return (
    <>
      <ul className="columns-[10rem] gap-x-4">
        {cards.map((card) => (
          <li key={card.id} className="flex break-inside-avoid items-center">
            <button
              type="button"
              onClick={() => setOpened(card)}
              aria-label={`Ouvrir ${card.name} ${card.number}`}
              className="min-h-11 min-w-12 text-left tabular-nums"
            >
              {card.number}
            </button>
            <VariantBoxes card={card} onOpen={() => setOpened(card)} />
          </li>
        ))}
      </ul>
      {opened && <CardSheet card={opened} onClose={() => setOpened(null)} />}
    </>
  )
}
