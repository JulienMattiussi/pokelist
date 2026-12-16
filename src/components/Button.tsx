import type { ButtonHTMLAttributes } from 'react'

const STYLES = {
  primary: 'border-sun-dark bg-sun text-on-sun [--edge:var(--color-sun-dark)]',
  secondary: 'border-line bg-surface text-ink [--edge:var(--color-line)]',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof STYLES
}

/** A thick key, that goes down when pressed. */
export function Button({ look = 'primary', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-xl border-2 px-4 font-extrabold shadow-[0_4px_0_var(--edge)] transition-[translate,box-shadow] enabled:active:translate-y-1 enabled:active:shadow-none disabled:opacity-50 ${STYLES[look]} ${className}`}
      {...props}
    />
  )
}
