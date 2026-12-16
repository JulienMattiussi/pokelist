import { useRef, useState } from 'react'
import { AccountSection } from '@/components/AccountSection'
import { Button } from '@/components/Button'
import { PrivacyLink } from '@/components/PrivacyLink'
import { useCatalogState } from '@/features/catalog'
import { importCollection, toFile, useCollection } from '@/features/collection'

function download(name: string, content: unknown): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function DataScreen() {
  const collection = useCollection()
  const { fetchedAt, status, refresh } = useCatalogState()
  const picker = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState('')

  const importFile = async (file: File) => {
    const content: unknown = await file
      .text()
      .then((text) => JSON.parse(text) as unknown)
      .catch(() => null)
    setResult(
      importCollection(content)
        ? 'Fichier importé et fusionné avec tes cartes.'
        : "Ce fichier n'est pas un export de Pokelist : rien n'a été modifié.",
    )
  }

  return (
    <div className="grid max-w-prose gap-8">
      <h1 className="text-3xl">Données</h1>
      <AccountSection />
      <section className="grid gap-3">
        <h2 className="text-xl">Export et import</h2>
        <p>
          Pour garder une copie de tes cartes dans un fichier, ou les reprendre ailleurs sans
          compte. À l'import, la modification la plus récente de chaque carte est gardée.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              download(`pokelist-${new Date().toISOString().slice(0, 10)}.json`, toFile(collection))
            }
          >
            Exporter
          </Button>
          <Button look="secondary" onClick={() => picker.current?.click()}>
            Importer
          </Button>
          <input
            ref={picker}
            type="file"
            accept="application/json,.json"
            aria-label="Fichier à importer"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importFile(file)
              // So that the same file can be picked again.
              event.target.value = ''
            }}
          />
        </div>
        <p role="status">{result}</p>
      </section>
      <section className="grid justify-items-start gap-3">
        <h2 className="text-xl">Catalogue</h2>
        <p>
          {fetchedAt
            ? `Téléchargé le ${new Date(fetchedAt).toLocaleDateString('fr-FR')}, renouvelé chaque semaine.`
            : 'Pas encore téléchargé.'}
        </p>
        <Button look="secondary" disabled={status === 'loading'} onClick={refresh}>
          {status === 'loading' ? 'Téléchargement...' : 'Mettre à jour'}
        </Button>
        {status === 'failed' && (
          <p role="alert" className="text-danger">
            Le téléchargement a échoué. Vérifie ta connexion puis réessaie.
          </p>
        )}
        <p className="text-sm text-muted">
          Données et images :{' '}
          <a className="underline" href="https://tcgdex.dev">
            TCGdex
          </a>
          . Pokelist n'est pas affilié à Nintendo, Creatures, GAME FREAK ou The Pokémon Company.
        </p>
        <div className="text-sm text-muted">
          <PrivacyLink />
        </div>
      </section>
    </div>
  )
}
