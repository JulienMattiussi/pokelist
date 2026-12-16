import { useState } from 'react'
import { cardImage, type Card } from '@/features/catalog'

interface Props {
  card: Card
  quality: 'low' | 'high'
}

/** The real picture or, without one (or offline), a blank card with its name. */
export function CardPicture({ card, quality }: Props) {
  const [broken, setBroken] = useState(false)
  const source = cardImage(card, quality)
  const frame = 'aspect-[63/88] w-full rounded-[4.5%/3.2%]'
  if (!source || broken) {
    return (
      <span
        className={`${frame} grid place-content-center gap-1 border border-dashed border-line bg-surface p-2 text-center`}
      >
        <span className="text-sm font-medium break-words">{card.name}</span>
        <span className="text-xs text-muted">{card.number}</span>
      </span>
    )
  }
  return (
    <img
      src={source}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className={`${frame} bg-line object-cover`}
    />
  )
}
