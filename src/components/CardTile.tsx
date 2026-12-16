import type { Card } from '@/features/catalog'
import { CardPicture } from './CardPicture'
import { VariantBoxes } from './VariantBoxes'

interface Props {
  card: Card
  setName?: string
  /** The cards not owned are dimmed, as the empty pockets of a binder. */
  dimmed: boolean
  onOpen: () => void
}

export function CardTile({ card, setName, dimmed, onOpen }: Props) {
  return (
    <li className="grid grid-cols-1 content-start gap-1">
      <button
        type="button"
        onClick={onOpen}
        aria-label={['Ouvrir', card.name, card.number, setName].filter(Boolean).join(' ')}
        className={`transition-transform hover:-rotate-2 hover:scale-105 ${dimmed ? 'opacity-45' : ''}`}
      >
        <CardPicture card={card} quality="low" />
      </button>
      <p className="text-sm leading-tight">
        <span className="block truncate font-bold">{card.name}</span>
        <span className="block truncate text-muted tabular-nums">
          {card.number}
          {setName && `, ${setName}`}
        </span>
      </p>
      {/* The boxes have a margin of their own, to be easy to touch. */}
      <span className="-ml-0.5">
        <VariantBoxes card={card} onOpen={onOpen} named />
      </span>
    </li>
  )
}
