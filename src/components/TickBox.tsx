import type { Card, Variant } from '@/features/catalog'
import { VARIANT_LABELS, variantColor } from './variants'

interface Props {
  card: Card
  variant: Variant
  ticked: boolean
  /** Counted in the box from two on. */
  copies?: number
  /** The whole name of the version, rather than its first letter. */
  named?: boolean
  onClick: () => void
}

/** The box of one version of a card, filled once ticked. */
export function TickBox({ card, variant, ticked, copies = 1, named = false, onClick }: Props) {
  const label = VARIANT_LABELS[variant]
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={ticked}
      aria-label={`${card.name} ${card.number}, ${label}${copies > 1 ? `, ${copies} exemplaires` : ''}`}
      onClick={onClick}
      className={`grid h-11 shrink-0 place-items-center ${named ? 'px-0.5' : 'w-10'} ${variantColor(card, variant)}`}
    >
      <span
        className={`grid h-7 min-w-7 place-items-center rounded-md border-2 border-current px-0.5 font-bold ${named ? 'text-[0.6875rem]' : 'text-sm'} ${ticked ? 'animate-tick bg-current' : ''}`}
      >
        <span className={ticked ? 'text-surface' : ''}>
          {named ? label : label[0]}
          {copies > 1 && `${named ? ' ' : ''}${copies}`}
        </span>
      </span>
    </button>
  )
}
