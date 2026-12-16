import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/App'
import { readSignInOutcome, startSync } from '@/features/account'
import { CatalogProvider } from '@/features/catalog'
import '@/index.css'

const signIn = readSignInOutcome()
startSync(signIn.signedIn)

// Not in development: the pages served there change all the time.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
    // The app works without it, with a network.
    console.warn('Service worker:', error)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CatalogProvider>
      <App notice={signIn.message} />
    </CatalogProvider>
  </StrictMode>,
)
