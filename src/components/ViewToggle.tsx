import type { ReactNode } from 'react'
import type { View } from '@/lib/useView'
import { Icon } from './Icon'

const VIEWS: { view: View; label: string; drawing: ReactNode }[] = [
  {
    view: 'pictures',
    label: 'Images',
    // A card: its picture, then its text.
    drawing: (
      <>
        <rect x="5" y="2.5" width="14" height="19" rx="2" />
        <rect x="8" y="5.5" width="8" height="6.5" rx="0.5" />
        <path d="M8 15.5h8M8 18.5h5" />
      </>
    ),
  },
  {
    view: 'checklist',
    label: 'Checklist',
    drawing: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
        <path d="m8 12.5 3 3 5.5-6.5" />
      </>
    ),
  },
]

interface Props {
  value: View
  onChange: (view: View) => void
}

export function ViewToggle({ value, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Affichage"
      className="flex shrink-0 rounded-xl border-2 border-line bg-surface"
    >
      {VIEWS.map(({ view, label, drawing }) => (
        <button
          key={view}
          type="button"
          aria-pressed={view === value}
          aria-label={label}
          title={label}
          onClick={() => onChange(view)}
          className="grid size-11 place-items-center rounded-[0.6rem] text-muted aria-pressed:bg-sun aria-pressed:text-on-sun"
        >
          <Icon>{drawing}</Icon>
        </button>
      ))}
    </div>
  )
}
