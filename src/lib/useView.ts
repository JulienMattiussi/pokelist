import { useState } from 'react'
import { readJson, writeJson } from './storage'

export type View = 'pictures' | 'checklist'

const KEY = 'pokelist.view'

/** How the cards are shown: the last choice, for every screen. */
export function useView(): [View, (view: View) => void] {
  const [view, setView] = useState<View>(() =>
    readJson(KEY) === 'checklist' ? 'checklist' : 'pictures',
  )
  const choose = (next: View) => {
    setView(next)
    writeJson(KEY, next)
  }
  return [view, choose]
}
