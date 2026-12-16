import type { Card } from '@/features/catalog'
import { changeCopies, useCollection } from '@/features/collection'
import { VARIANT_LABELS, variantColor } from './variants'

interface Props {
  card: Card
  /** Several copies: not emptied by a tap, shown in the sheet to be changed there. */
  onOpen: () => void
}

/** One box per version of the card, filled when owned: a tap ticks it or not. */
export function VariantBoxes({ card, onOpen }: Props) {
  const entry = useCollection().cards[card.id]
  return (
    <span className="flex">
      {card.variants.map((variant) => {
        const copies = entry?.owned[variant] ?? 0
        const label = VARIANT_LABELS[variant]
        return (
          <button
            key={variant}
            type="button"
            role="checkbox"
            aria-checked={copies > 0}
            aria-label={`${card.name} ${card.number}, ${label}${copies > 1 ? `, ${copies} exemplaires` : ''}`}
            onClick={() =>
              copies > 1 ? onOpen() : changeCopies(card.id, variant, copies === 1 ? -1 : 1)
            }
            className={`grid h-11 w-10 shrink-0 place-items-center ${variantColor(card, variant)}`}
          >
            <span
              className={`grid h-7 min-w-7 place-items-center rounded-md border-2 border-current px-0.5 text-sm font-bold ${copies > 0 ? 'animate-tick bg-current' : ''}`}
            >
              <span className={copies > 0 ? 'text-surface' : ''}>
                {label[0]}
                {copies > 1 && copies}
              </span>
            </span>
          </button>
        )
      })}
    </span>
  )
}
