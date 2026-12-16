/** How many typos are forgiven: none in a short word, it would match anything. */
const allowedTypos = (word: string) => (word.length < 5 ? 0 : word.length < 8 ? 1 : 2)

/**
 * Whether a word is, give or take a few typos, the beginning of another: a
 * wrong, missing, extra letter, or two swapped ones.
 */
function isCloseTo(typed: string, word: string): boolean {
  const allowed = allowedTypos(typed)
  // Edits from each beginning of what is typed (rows) to each beginning of the word.
  let beforeLast: number[] = []
  let last = Array.from({ length: word.length + 1 }, (_, index) => index)
  for (let row = 1; row <= typed.length; row++) {
    const current = [row]
    for (let column = 1; column <= word.length; column++) {
      const same = typed[row - 1] === word[column - 1]
      let edits = Math.min(
        last[column]! + 1,
        current[column - 1]! + 1,
        last[column - 1]! + (same ? 0 : 1),
      )
      const swapped =
        row > 1 &&
        column > 1 &&
        typed[row - 1] === word[column - 2] &&
        typed[row - 2] === word[column - 1]
      if (swapped) edits = Math.min(edits, beforeLast[column - 2]! + 1)
      current.push(edits)
    }
    beforeLast = last
    last = current
  }
  return Math.min(...last) <= allowed
}

/** Both already folded (lib/text.ts). */
export function resembles(typed: string, name: string): boolean {
  return (
    name.includes(typed) ||
    (allowedTypos(typed) > 0 && name.split(/[^a-z0-9]+/).some((word) => isCloseTo(typed, word)))
  )
}
