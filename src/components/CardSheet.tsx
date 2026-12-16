import { useEffect, useRef } from 'react'
import { useCatalog, VARIANTS, type Card } from '@/features/catalog'
import { changeCopies, useCollection } from '@/features/collection'
import { Button } from './Button'
import { CardPicture } from './CardPicture'
import { VARIANT_LABELS } from './variants'

export function CardSheet({ card, onClose }: { card: Card; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const set = useCatalog().setsById.get(card.setId)
  const entry = useCollection().cards[card.id]

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="card-title"
      onClose={onClose}
      onClick={(event) => {
        // The backdrop: the content has its own element.
        if (event.target === dialog.current) dialog.current.close()
      }}
      className="m-auto max-h-[94dvh] w-[min(94vw,42rem)] rounded-3xl border-4 border-case bg-surface text-ink backdrop:bg-black/60"
    >
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:gap-6 sm:p-6">
        <div className="mx-auto w-full max-w-56 sm:max-w-none">
          <CardPicture card={card} quality="high" />
        </div>
        <div className="grid content-start gap-4">
          <div>
            <h2 id="card-title" className="text-2xl">
              {card.name}
            </h2>
            <p className="text-muted">
              {set?.name}, n° {card.number}
              {set && set.official > 0 && `/${set.official}`}
            </p>
          </div>
          <ul className="grid gap-2">
            {VARIANTS.map((variant) => {
              const copies = entry?.owned[variant] ?? 0
              // Owned although TCGdex does not know it: still to be removed.
              if (copies === 0 && !card.variants.includes(variant)) return null
              const label = VARIANT_LABELS[variant]
              return (
                <li key={variant} className="flex items-center gap-2">
                  <span className="flex-1">{label}</span>
                  <Button
                    look="secondary"
                    aria-label={`Retirer un exemplaire ${label}`}
                    disabled={copies === 0}
                    onClick={() => changeCopies(card.id, variant, -1)}
                  >
                    -
                  </Button>
                  <output
                    aria-label={`Exemplaires ${label}`}
                    className="w-8 text-center font-bold tabular-nums"
                  >
                    {copies}
                  </output>
                  <Button
                    look="secondary"
                    aria-label={`Ajouter un exemplaire ${label}`}
                    onClick={() => changeCopies(card.id, variant, 1)}
                  >
                    +
                  </Button>
                </li>
              )
            })}
          </ul>
          <Button onClick={() => dialog.current?.close()}>Fermer</Button>
        </div>
      </div>
    </dialog>
  )
}
