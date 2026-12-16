import type { Card } from '@/features/catalog'
import { changeCopies, useCollection } from '@/features/collection'
import { TickBox } from './TickBox'

interface Props {
  card: Card
  /** Several copies: not emptied by a tap, shown in the sheet to be changed there. */
  onOpen: () => void
  /** The whole name of each version, rather than its first letter. */
  named?: boolean
}

/** One box per version of the card, filled when owned: a tap ticks it or not. */
export function VariantBoxes({ card, onOpen, named = false }: Props) {
  const entry = useCollection().cards[card.id]
  return (
    <span className="flex">
      {card.variants.map((variant) => {
        const copies = entry?.owned[variant] ?? 0
        return (
          <TickBox
            key={variant}
            card={card}
            variant={variant}
            ticked={copies > 0}
            copies={copies}
            named={named}
            onClick={() =>
              copies > 1 ? onOpen() : changeCopies(card.id, variant, copies === 1 ? -1 : 1)
            }
          />
        )
      })}
    </span>
  )
}
