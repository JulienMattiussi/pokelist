import type { Card } from '@/features/catalog'
import { countVersions, useCollection } from '@/features/collection'
import { plural } from '@/lib/text'

/** How much is owned of these cards, worded the same way on every screen. */
export function VersionCount({ cards }: { cards: Card[] }) {
  const { owned, total } = countVersions(cards, useCollection())
  return (
    <>
      {owned} / {total} versions possédées, {plural(cards.length, 'carte')}
    </>
  )
}
