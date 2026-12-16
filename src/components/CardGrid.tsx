import { useState } from 'react'
import { useCatalog, type Card } from '@/features/catalog'
import { countOwned, useCollection } from '@/features/collection'
import { CardSheet } from './CardSheet'
import { CardTile } from './CardTile'

interface Props {
  cards: Card[]
  dimMissing?: boolean
  /** For cards of several sets side by side. */
  showSet?: boolean
}

export function CardGrid({ cards, dimMissing = false, showSet = false }: Props) {
  const { setsById } = useCatalog()
  const { cards: entries } = useCollection()
  const [opened, setOpened] = useState<Card | null>(null)
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-4">
        {cards.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            setName={showSet ? setsById.get(card.setId)?.name : undefined}
            dimmed={dimMissing && countOwned(entries[card.id]) === 0}
            onOpen={() => setOpened(card)}
          />
        ))}
      </ul>
      {opened && <CardSheet card={opened} onClose={() => setOpened(null)} />}
    </>
  )
}
