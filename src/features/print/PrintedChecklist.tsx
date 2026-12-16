import { variantColor } from '@/components/variants'
import { VARIANTS, type Card, type CardSet } from '@/features/catalog'
import { useCollection } from '@/features/collection'
import { layOut, shortNumber, type Block } from './layout'

/** Only on paper: the list of a set as one would draw it by hand, its owned versions ticked. */
export function PrintedChecklist({ set, cards }: { set: CardSet; cards: Card[] }) {
  const { blocks, rowHeight, numberWidth } = layOut(set, cards)
  return (
    <div aria-hidden className="hidden text-black print:block">
      <p className="mx-auto mb-[6mm] w-fit border-2 border-black px-[6mm] py-[1.5mm] text-center text-[16pt] font-bold uppercase">
        {set.name}
      </p>
      {blocks.map((block, index) => (
        <PrintedBlock key={index} {...block} rowHeight={rowHeight} numberWidth={numberWidth} />
      ))}
      <p className="mt-[3mm] text-[8pt]">
        1re case : normale (rouge si la carte est rare). 2e case, bleue : reverse. 3e case, dorée :
        holo.
      </p>
    </div>
  )
}

function PrintedBlock({
  cards,
  columns,
  slots,
  rowHeight,
  numberWidth,
}: Block & { rowHeight: number; numberWidth: number }) {
  const { cards: entries } = useCollection()
  const box = rowHeight * 0.68
  return (
    <ul className="mb-[6mm] gap-x-[4mm]" style={{ columnCount: columns }}>
      {cards.map((card) => (
        <li
          key={card.id}
          className="flex break-inside-avoid items-center"
          style={{ height: `${rowHeight}mm` }}
        >
          <span
            className="pr-[2mm] text-right text-[11pt] tabular-nums"
            style={{ width: `${numberWidth}mm` }}
          >
            {shortNumber(card)}
          </span>
          {VARIANTS.slice(0, slots).map((variant) => (
            <span key={variant} className={`w-[7mm] ${variantColor(card, variant)}`}>
              {card.variants.includes(variant) && (
                <span
                  className="grid place-items-center border-[0.4mm] border-current leading-none font-black"
                  style={{ width: `${box}mm`, height: `${box}mm`, fontSize: `${box}mm` }}
                >
                  {entries[card.id]?.owned[variant] ? '✓' : ''}
                </span>
              )}
            </span>
          ))}
        </li>
      ))}
    </ul>
  )
}
