import type { ReactNode } from 'react'
import type { View } from '@/lib/useView'
import { ViewToggle } from './ViewToggle'

interface Props {
  title: string
  view: View
  onViewChange: (view: View) => void
  /** More keys, at the right of the switch. */
  children?: ReactNode
}

/** The title of a screen of cards, and how they are shown. */
export function CardsTitle({ title, view, onViewChange, children }: Props) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="min-w-0 text-2xl wrap-break-word min-[400px]:text-3xl">{title}</h1>
      <div className="flex shrink-0 items-center gap-2">
        <ViewToggle value={view} onChange={onViewChange} />
        {children}
      </div>
    </div>
  )
}
