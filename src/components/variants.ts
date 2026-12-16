import type { Card, Variant } from '@/features/catalog'

export const VARIANT_LABELS: Record<Variant, string> = {
  standard: 'Normale',
  reverse: 'Reverse',
  holo: 'Holo',
}

/** The colours of the paper lists: black, or red for the rare ones, and blue for the reverse; gold for the holo. */
export function variantColor(card: Card, variant: Variant): string {
  if (variant === 'reverse') return 'text-owned'
  if (variant === 'holo') return 'text-holo'
  return card.rare ? 'text-rare' : 'text-ink'
}
