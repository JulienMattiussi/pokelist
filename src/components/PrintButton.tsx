import { Icon } from './Icon'

const LABEL = 'Imprimer la checklist'

export function PrintButton() {
  return (
    <button
      type="button"
      aria-label={LABEL}
      title={LABEL}
      onClick={() => window.print()}
      className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface text-muted"
    >
      <Icon>
        <path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <path d="M7 14h10v7H7z" />
      </Icon>
    </button>
  )
}
