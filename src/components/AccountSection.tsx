import { useState } from 'react'
import { signOut, syncNow, useAccount } from '@/features/account'
import { Button } from './Button'

const STATUS: Record<ReturnType<typeof useAccount>['status'], string> = {
  'signed-out':
    'Connecte-toi pour enregistrer tes cartes dans ton Google Drive et les retrouver sur tous tes appareils. Pokelist ne voit que son propre fichier, rien d’autre dans ton Drive.',
  syncing: 'Synchronisation avec ton Drive...',
  synced: 'Tes cartes sont à jour dans ton Drive, fichier pokelist.json.',
  waiting:
    'Google ne répond pas pour le moment. Tes cartes sont gardées sur cet appareil et seront envoyées dès que possible.',
  expired:
    'Ta session Google est terminée. Tes cartes sont gardées sur cet appareil : reconnecte-toi pour les synchroniser.',
  unreadable:
    'Le fichier pokelist.json de ton Drive est illisible ou vient d’une version plus récente. Il n’a pas été modifié : recharge la page ou restaure une version précédente du fichier dans Drive.',
}

export function AccountSection() {
  const { status, email } = useAccount()
  const [signOutFailed, setSignOutFailed] = useState(false)
  const needsSignIn = status === 'signed-out' || status === 'expired'
  return (
    <section className="grid justify-items-start gap-3">
      <h2 className="text-xl">Compte Google</h2>
      {email && <p className="font-bold">{email}</p>}
      <p role="status">{STATUS[status]}</p>
      <div className="flex flex-wrap gap-2">
        {needsSignIn ? (
          <Button onClick={() => window.location.assign('/api/auth/login')}>
            Se connecter avec Google
          </Button>
        ) : (
          <Button disabled={status === 'syncing'} onClick={() => void syncNow()}>
            Synchroniser
          </Button>
        )}
        {status !== 'signed-out' && (
          <Button
            look="secondary"
            onClick={() => void signOut().then((done) => setSignOutFailed(!done))}
          >
            Se déconnecter
          </Button>
        )}
      </div>
      {signOutFailed && (
        <p role="alert" className="text-danger">
          La déconnexion n'a pas abouti. Vérifie ta connexion puis réessaie.
        </p>
      )}
    </section>
  )
}
