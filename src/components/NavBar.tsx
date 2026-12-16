import { href } from '@/lib/useHashPath'
import { paths, setIdFrom } from '@/paths'

const TABS = [
  { path: paths.sets, label: 'Séries' },
  { path: paths.owned, label: 'Possédées' },
  { path: paths.wanted, label: 'Recherchées' },
  { path: paths.data, label: 'Données' },
]

/** At the bottom on a phone, within reach of the thumb; in the case's lid on a computer. */
export function NavBar({ path }: { path: string }) {
  const current = setIdFrom(path) === null ? path : paths.sets
  return (
    <nav
      aria-label="Écrans"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t-4 border-case-dark bg-case px-1 pb-[env(safe-area-inset-bottom)] sm:static sm:gap-1 sm:border-0 sm:p-0"
    >
      {TABS.map((tab) => (
        <a
          key={tab.path}
          href={href(tab.path)}
          aria-current={tab.path === current ? 'page' : undefined}
          className="my-1.5 grid min-h-11 flex-1 place-items-center rounded-lg text-xs font-bold text-white outline-white aria-[current]:bg-sun aria-[current]:text-on-sun sm:my-0 sm:flex-none sm:px-4 sm:text-base"
        >
          {tab.label}
        </a>
      ))}
    </nav>
  )
}
