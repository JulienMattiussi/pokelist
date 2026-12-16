import { useEffect, useMemo, useRef, useState } from 'react'
import type { Card, CardSet } from '@/features/catalog'
import { layOut } from '@/features/print/layout'
import { readSheet, type Sheet } from '@/features/sheet'
import { plural } from '@/lib/text'
import { Button } from './Button'
import { PhotoInput } from './PhotoInput'
import { SheetReview } from './SheetReview'

type Step =
  | { name: 'choose'; problem?: string }
  | { name: 'reading' }
  | { name: 'review'; sheet: Sheet }
  | { name: 'added'; count: number; undo: () => void }

interface Props {
  set: CardSet
  cards: Card[]
  onClose: () => void
}

/** From the photo of a ticked sheet to the owned cards. */
export function SheetReader({ set, cards, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<Step>({ name: 'choose' })
  const ordered = useMemo(
    () => layOut(set, cards).blocks.flatMap((block) => block.cards),
    [set, cards],
  )
  const url = step.name === 'review' ? step.sheet.url : null

  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  const read = async (file: File) => {
    setStep({ name: 'reading' })
    try {
      const sheet = await readSheet(file)
      setStep(
        sheet.rows.length === 0
          ? {
              name: 'choose',
              problem:
                "Aucune case trouvée. Reprends la photo bien d'aplomb, la feuille entière dans le cadre, sans ombre.",
            }
          : { name: 'review', sheet },
      )
    } catch (error) {
      console.error('Sheet:', error)
      setStep({
        name: 'choose',
        problem: "Cette photo n'a pas pu être lue. Essaie avec une autre.",
      })
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="sheet-title"
      onClose={onClose}
      className="m-auto max-h-[96dvh] w-[min(96vw,56rem)] rounded-3xl border-4 border-case bg-surface text-ink backdrop:bg-black/60"
    >
      <div className="grid grid-cols-1 gap-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="sheet-title" className="text-2xl">
            Lire une feuille
          </h2>
          <Button look="secondary" onClick={() => dialog.current?.close()}>
            Fermer
          </Button>
        </div>
        {step.name === 'choose' && (
          <>
            <p>
              Prends en photo ta liste cochée de <b>{set.name}</b> : des colonnes de cases, dans
              l'ordre des numéros. La photo reste sur ton appareil.
            </p>
            {step.problem && (
              <p role="alert" className="text-danger">
                {step.problem}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <PhotoInput label="Prendre une photo" camera onPick={read} />
              <PhotoInput label="Choisir une photo" onPick={read} />
            </div>
          </>
        )}
        {step.name === 'reading' && <p role="status">Lecture de la feuille...</p>}
        {step.name === 'review' && (
          <SheetReview
            sheet={step.sheet}
            cards={ordered}
            onAdded={(count, undo) => setStep({ name: 'added', count, undo })}
          />
        )}
        {step.name === 'added' && (
          <>
            <p role="status">
              {plural(step.count, 'version ajoutée', 'versions ajoutées')} à tes cartes possédées.
            </p>
            <Button
              look="secondary"
              className="justify-self-start"
              onClick={() => {
                step.undo()
                dialog.current?.close()
              }}
            >
              Annuler l'ajout
            </Button>
          </>
        )}
      </div>
    </dialog>
  )
}
