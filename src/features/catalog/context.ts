import { createContext, useContext } from 'react'
import type { Catalog } from './catalog'

interface CatalogState {
  /** Null until a first download, or the cache, has been read. */
  catalog: Catalog | null
  fetchedAt: number | null
  status: 'loading' | 'idle' | 'failed'
  refresh: () => void
}

export const CatalogContext = createContext<CatalogState | null>(null)

export function useCatalogState(): CatalogState {
  const state = useContext(CatalogContext)
  if (!state) throw new Error('CatalogProvider is missing')
  return state
}

/** For the screens, only shown once the catalogue is there. */
export function useCatalog(): Catalog {
  const { catalog } = useCatalogState()
  if (!catalog) throw new Error('The catalogue is not loaded yet')
  return catalog
}
