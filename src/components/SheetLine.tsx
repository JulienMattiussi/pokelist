import { useState } from 'react'
import { shortNumber } from '@/features/print/layout'
import type { Variant } from '@/features/catalog'
import type { Correction, Line, Row, Sheet } from '@/features/sheet'
import { Button } from './Button'
import { TickBox } from './TickBox'

interface Props {
  sheet: Sheet
  line: Line
  isTicked: (variant: Variant) => boolean
  onTick: (variant: Variant, ticked: boolean) => void
  onCorrect: (correction: Correction) => void
}

/** The row as it is on the photo: its number, then its boxes. */
function frameOf(row: Row): string {
  const boxes = row.map(({ x, width }) => ({ left: x, right: x + width }))
  const [{ x, y, width, height }] = row as [Row[number]]
  const left = x - width * 2.8
  const right = Math.max(...boxes.map((box) => box.right), x + width * 2.6) + width * 0.5
  return [left, y - height * 0.45, right - left, height * 1.9].join(' ')
}

/** A card of the sheet: what was drawn, and what was understood. */
export function SheetLine({ sheet, line, isTicked, onTick, onCorrect }: Props) {
  const [open, setOpen] = useState(false)
  const { card, doubtful } = line
  return (
    <li
      className={`grid gap-2 rounded-xl border-2 bg-surface p-2 [contain-intrinsic-size:auto_4rem] [content-visibility:auto] ${doubtful ? 'border-sun-dark' : 'border-line'}`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`Corriger la ligne ${card.name} ${card.number}`}
          onClick={() => setOpen(!open)}
          className="h-12 min-w-0 flex-1 overflow-hidden rounded-lg bg-white"
        >
          <svg aria-hidden viewBox={frameOf(line.row)} className="size-full">
            <image href={sheet.url} width={sheet.width} height={sheet.height} />
          </svg>
        </button>
        <span className="w-9 text-right font-bold tabular-nums">{shortNumber(card)}</span>
        <span className="flex min-w-20 shrink-0">
          {card.variants.map((variant) => (
            <TickBox
              key={variant}
              card={card}
              variant={variant}
              ticked={isTicked(variant)}
              onClick={() => onTick(variant, !isTicked(variant))}
            />
          ))}
        </span>
      </div>
      {open && (
        <div className="grid gap-2 border-t-2 border-line pt-2 text-sm">
          <p>
            <b>{card.name}</b>. Si le numéro de la photo est un autre, change-le : les lignes
            suivantes suivent.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button look="secondary" onClick={() => onCorrect({ shift: -1 })}>
              Carte d'avant
            </Button>
            <Button look="secondary" onClick={() => onCorrect({ shift: 1 })}>
              Carte d'après
            </Button>
            <Button look="secondary" onClick={() => onCorrect({ ignored: true })}>
              Ignorer la ligne
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
