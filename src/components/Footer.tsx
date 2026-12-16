import { PrivacyLink } from './PrivacyLink'

/** What the app is and does with Google: asked by Google on the home page. */
export function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-4 print:hidden">
      <div className="border-t-2 border-line pt-4 text-sm text-muted">
        <p>
          Pokelist sert à suivre ses cartes Pokémon possédées et recherchées, série par série. La
          connexion Google, facultative, enregistre tes cartes dans ton propre Drive pour les
          retrouver sur tous tes appareils.
        </p>
        <PrivacyLink />
      </div>
    </footer>
  )
}
