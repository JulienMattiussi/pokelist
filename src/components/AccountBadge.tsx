import { useAccount } from '@/features/account'
import { href } from '@/lib/useHashPath'
import { paths } from '@/paths'

const LABELS: Record<ReturnType<typeof useAccount>['status'], string> = {
  'signed-out': 'Se connecter',
  syncing: 'Synchro...',
  synced: 'À jour',
  waiting: 'En attente',
  expired: 'Se reconnecter',
  unreadable: 'Erreur',
}

/** Where the cards stand with Drive; the details are on the data screen. */
export function AccountBadge() {
  const { status } = useAccount()
  return (
    <a
      href={href(paths.data)}
      className="grid min-h-11 place-items-center rounded-lg border-2 border-case-dark px-3 text-sm font-bold outline-white"
    >
      {LABELS[status]}
    </a>
  )
}
