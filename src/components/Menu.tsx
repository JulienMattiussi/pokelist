import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

interface Props {
  label: string
  items: { label: string; drawing: ReactNode; onClick: () => void }[]
}

/** What is only needed now and then, behind one key. */
export function Menu({ label, items }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPress = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen(!open)}
        className="grid size-12 place-items-center rounded-xl border-2 border-line bg-surface text-muted aria-expanded:border-sun-dark aria-expanded:bg-sun aria-expanded:text-on-sun"
      >
        <Icon>
          <path d="M4 6.5h16M4 12h16M4 17.5h16" />
        </Icon>
      </button>
      {open && (
        <ul className="absolute top-full right-0 z-10 mt-2 w-max rounded-xl border-2 border-line bg-surface p-1 shadow-lg">
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  item.onClick()
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left font-bold hover:bg-page"
              >
                <Icon>{item.drawing}</Icon>
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
