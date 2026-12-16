import { useEffect } from 'react'
import { Button } from '@/components/Button'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { useCatalogState } from '@/features/catalog'
import { useCollection } from '@/features/collection'
import { useHashPath } from '@/lib/useHashPath'
import { paths, setIdFrom } from '@/paths'
import { OwnedScreen, WantedScreen } from '@/screens/CollectionScreens'
import { DataScreen } from '@/screens/DataScreen'
import { SetScreen } from '@/screens/SetScreen'
import { SetsScreen } from '@/screens/SetsScreen'

interface Props {
  /** Why the sign-in failed, if it just did. */
  notice?: string | null
}

export function App({ notice }: Props) {
  const path = useHashPath()
  const { unsaved } = useCollection()

  // Braces needed: scrollTo returns a promise in recent browsers, not a clean-up.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <div className="pb-24 sm:pb-8 print:p-0">
      <Header path={path} />
      {notice && (
        <p role="alert" className="m-4 rounded-lg border border-line bg-surface p-3 print:hidden">
          {notice}
        </p>
      )}
      {unsaved && (
        <p
          role="alert"
          className="m-4 print:hidden rounded-lg border border-danger p-3 text-danger"
        >
          Le navigateur refuse d'enregistrer tes cartes : exporte-les depuis l'écran Données avant
          de fermer la page.
        </p>
      )}
      <main className="mx-auto max-w-6xl p-4 sm:pt-6 print:max-w-none print:p-0">
        <Screen path={path} />
      </main>
      {path === paths.sets && <Footer />}
    </div>
  )
}

function Screen({ path }: { path: string }) {
  const { catalog, status, refresh } = useCatalogState()
  // Reachable without a catalogue: the cards can always be exported.
  if (path === paths.data) return <DataScreen />
  if (!catalog) {
    return status === 'failed' ? (
      <div className="grid justify-items-start gap-3">
        <p role="alert">
          Le catalogue des séries n'a pas pu être téléchargé. Vérifie ta connexion puis réessaie.
        </p>
        <Button onClick={refresh}>Réessayer</Button>
      </div>
    ) : (
      <p role="status" className="text-muted">
        Téléchargement du catalogue...
      </p>
    )
  }

  const setId = setIdFrom(path)
  // A key: the typed text and the filter belong to one set.
  if (setId !== null) return <SetScreen key={setId} setId={setId} />
  switch (path) {
    case paths.owned:
      return <OwnedScreen />
    case paths.wanted:
      return <WantedScreen />
    default:
      return <SetsScreen />
  }
}
