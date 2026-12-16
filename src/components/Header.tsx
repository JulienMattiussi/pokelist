import { AccountBadge } from './AccountBadge'
import { NavBar } from './NavBar'

const LIGHTS = ['bg-[#ff7a70]', 'bg-sun', 'bg-[#5fd38a]']

/** The lid of the case: its lens, its three lights, the name. */
export function Header({ path }: { path: string }) {
  return (
    <header className="print:hidden border-b-4 border-case-dark bg-case text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2.5">
        <span
          aria-hidden
          className="size-11 rounded-full border-4 border-white bg-[radial-gradient(circle_at_35%_30%,#e2f8ff_0_14%,#4fb7f0_20%,#1668b8_75%)] shadow-[0_3px_0_var(--color-case-dark)]"
        />
        <span className="font-display text-3xl tracking-wide [text-shadow:0_3px_0_var(--color-case-dark)]">
          Pokelist
        </span>
        <span aria-hidden className="flex gap-1.5 self-start pt-1">
          {LIGHTS.map((color) => (
            <span
              key={color}
              className={`size-3 rounded-full border-2 border-case-dark ${color}`}
            />
          ))}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <NavBar path={path} />
          <AccountBadge />
        </div>
      </div>
    </header>
  )
}
