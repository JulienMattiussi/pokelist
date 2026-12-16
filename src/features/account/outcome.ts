const MESSAGES: Record<string, string> = {
  failed: "La connexion à Google n'a pas abouti. Réessaie.",
  refused: 'Connexion annulée : tes cartes restent dans ce navigateur.',
  'no-drive':
    "Pour enregistrer tes cartes, Pokelist a besoin de l'accès à ses propres fichiers dans Google Drive. Reconnecte-toi en cochant cette case.",
}

/** How the sign-in went, left by our server in the address, which is cleaned up. */
export function readSignInOutcome(): { signedIn: boolean; message: string | null } {
  const url = new URL(window.location.href)
  const outcome = url.searchParams.get('auth')
  if (outcome === null) return { signedIn: false, message: null }
  url.searchParams.delete('auth')
  window.history.replaceState(null, '', url)
  return { signedIn: outcome === 'ok', message: MESSAGES[outcome] ?? null }
}
