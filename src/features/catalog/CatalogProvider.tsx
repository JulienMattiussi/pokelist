import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readCache, writeCache } from '@/lib/idb'
import { indexCatalog } from './catalog'
import { CatalogContext } from './context'
import { downloadCatalog } from './tcgdex'
import type { CatalogData } from './types'

/** To be changed with the shape of CatalogData: an older cache is then ignored. */
const CACHE_KEY = 'catalog-v3'
const FRESH_FOR = 7 * 24 * 60 * 60 * 1000

/** Serves the cached catalogue at once, and renews it when it is a week old. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CatalogData | null>(null)
  const [status, setStatus] = useState<'loading' | 'idle' | 'failed'>('loading')

  const download = useCallback(async () => {
    try {
      const fresh = await downloadCatalog()
      setData(fresh)
      setStatus('idle')
      await writeCache(CACHE_KEY, fresh)
    } catch {
      setStatus('failed')
    }
  }, [])

  useEffect(() => {
    let gone = false
    void readCache(CACHE_KEY).then((cached) => {
      if (gone) return
      const known = cached as CatalogData | null
      if (known) setData(known)
      if (known && Date.now() - known.fetchedAt < FRESH_FOR) setStatus('idle')
      else void download()
    })
    return () => {
      gone = true
    }
  }, [download])

  const catalog = useMemo(() => data && indexCatalog(data), [data])
  const value = useMemo(
    () => ({
      catalog,
      fetchedAt: data?.fetchedAt ?? null,
      status,
      refresh: () => {
        setStatus('loading')
        void download()
      },
    }),
    [catalog, data, status, download],
  )
  return <CatalogContext value={value}>{children}</CatalogContext>
}
