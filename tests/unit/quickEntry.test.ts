import { describe, expect, it } from 'vitest'
import { VARIANTS, type Variant } from '@/features/catalog'
import { parseQuickEntry } from '@/features/collection'

const cards = ['001', '002', '003', '025', '100', '9', '9a', 'H9', 'R', 'TG01'].map((number) => ({
  id: `set-${number}`,
  setId: 'set',
  number,
  name: number,
  rare: false,
  // 002 is only printed as usual, 003 only in reverse.
  variants: (number === '002'
    ? ['standard']
    : number === '003'
      ? ['reverse']
      : [...VARIANTS]) as Variant[],
}))

const read = (text: string) => {
  const { lines, unknown } = parseQuickEntry(text, cards)
  return { lines: lines.map((l) => `${l.card.number} ${l.variant} ${l.copies}`), unknown }
}

describe('parseQuickEntry', () => {
  it.each([
    ['25', ['025 standard 1']],
    ['025/165', ['025 standard 1']],
    ['25r', ['025 reverse 1']],
    ['25Hx3', ['025 holo 3']],
    ['25 x 2', ['025 standard 2']],
    ['25x2, 25', ['025 standard 3']],
    ['25 25r', ['025 standard 1', '025 reverse 1']],
    ['1-3', ['001 standard 1', '002 standard 1', '003 reverse 1']],
    ['1 - 3r', ['001 reverse 1', '003 reverse 1']],
    ['tg1', ['TG01 standard 1']],
    ['9 9a h9 r', ['9 standard 1', '9a standard 1', 'H9 standard 1', 'R standard 1']],
    ['9ar', ['9a reverse 1']],
  ])('reads « %s »', (text, lines) => expect(read(text)).toEqual({ lines, unknown: [] }))

  it('reports what it does not know, and keeps the rest', () => {
    expect(read('25 999 pikachu 2x0 2r')).toEqual({
      lines: ['025 standard 1'],
      unknown: ['999', 'pikachu', '2x0', '2r'],
    })
  })
})
