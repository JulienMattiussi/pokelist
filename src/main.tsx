import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/App'
import { readSignInOutcome, startSync } from '@/features/account'
import { CatalogProvider } from '@/features/catalog'
import '@/index.css'

const signIn = readSignInOutcome()
startSync(signIn.signedIn)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CatalogProvider>
      <App notice={signIn.message} />
    </CatalogProvider>
  </StrictMode>,
)
