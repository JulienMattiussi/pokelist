import { useState } from 'react'
import { setLogo, type CardSet } from '@/features/catalog'
import { href } from '@/lib/useHashPath'
import { paths } from '@/paths'

interface Props {
  set: CardSet
  /** In versions. */
  owned: number
  total: number
}

export function SetLink({ set, owned, total }: Props) {
  const logo = setLogo(set)
  const [broken, setBroken] = useState(false)
  return (
    <li>
      <a
        href={href(paths.set(set.id))}
        className="flex min-h-18 items-center gap-3 rounded-2xl border-2 border-line bg-surface p-3 shadow-[0_4px_0_var(--color-line)] transition-transform hover:-translate-y-0.5"
      >
        <span className="grid h-12 w-20 shrink-0 place-items-center">
          {logo && !broken ? (
            <img
              src={logo}
              alt=""
              loading="lazy"
              onError={() => setBroken(true)}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span aria-hidden className="text-xs text-muted uppercase">
              {set.id}
            </span>
          )}
        </span>
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="truncate font-bold">{set.name}</span>
          <span className="text-sm text-muted tabular-nums">
            {owned} / {total}
            {owned === total && <strong className="text-owned"> Complète !</strong>}
          </span>
          {owned > 0 && (
            <span
              aria-hidden
              className="h-2.5 overflow-hidden rounded-full border-2 border-sun-dark bg-page"
            >
              <span
                className="block h-full bg-sun"
                style={{ width: `${(owned / total) * 100}%` }}
              />
            </span>
          )}
        </span>
      </a>
    </li>
  )
}
