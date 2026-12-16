import { useMemo, useState } from 'react'
import type { Card } from '@/features/catalog'
import { applyQuickEntry, parseQuickEntry } from '@/features/collection'
import { plural } from '@/lib/text'
import { Button } from './Button'
import { TextField } from './TextField'
import { VARIANT_LABELS } from './variants'

export function QuickEntryForm({ cards }: { cards: Card[] }) {
  const [text, setText] = useState('')
  const [done, setDone] = useState<{ message: string; undo: () => void } | null>(null)
  const entry = useMemo(() => parseQuickEntry(text, cards), [text, cards])
  const copies = entry.lines.reduce((sum, line) => sum + line.copies, 0)

  const apply = () => {
    const undo = applyQuickEntry(entry)
    setDone({ message: plural(copies, 'exemplaire ajouté', 'exemplaires ajoutés'), undo })
    // What was not understood stays, to be corrected.
    setText(entry.unknown.join(' '))
  }

  return (
    <form
      className="grid gap-3 rounded-2xl border-2 border-line bg-surface p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (entry.lines.length > 0) apply()
      }}
    >
      <TextField
        label="Saisie rapide par numéro"
        placeholder="25 26r 31x2 40-45"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setDone(null)
        }}
        aria-describedby="quick-help"
      />
      <p id="quick-help" className="text-sm text-muted">
        26r : reverse, 26h : holo, 31x2 : deux exemplaires, 40-45 : toutes les cartes de 40 à 45.
      </p>
      {entry.lines.length > 0 && (
        <p className="text-sm">
          {entry.lines
            .slice(0, 12)
            .map(
              ({ card, variant, copies: count }) =>
                `${card.name}${variant === 'standard' ? '' : ` ${VARIANT_LABELS[variant].toLowerCase()}`}${count > 1 ? ` x${count}` : ''}`,
            )
            .join(', ')}
          {entry.lines.length > 12 && ` et ${entry.lines.length - 12} de plus`}
        </p>
      )}
      {entry.unknown.length > 0 && (
        <p className="text-sm text-danger">
          Introuvable dans cette série : {entry.unknown.join(', ')}
        </p>
      )}
      <Button type="submit" className="justify-self-start" disabled={entry.lines.length === 0}>
        Ajouter aux possédées
      </Button>
      <div role="status">
        {done && (
          <p className="flex items-center gap-3">
            {done.message}
            <Button
              look="secondary"
              onClick={() => {
                done.undo()
                setDone(null)
              }}
            >
              Annuler
            </Button>
          </p>
        )}
      </div>
    </form>
  )
}
