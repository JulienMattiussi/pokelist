import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

/** text-base: under 16px, iPhones zoom in on the focused field. */
export function TextField({ label, ...props }: Props) {
  return (
    <label className="grid gap-1 text-sm font-bold">
      {label}
      <input
        className="min-h-11 w-full rounded-xl border-2 border-line bg-surface px-3 text-base font-normal placeholder:text-muted"
        autoComplete="off"
        {...props}
      />
    </label>
  )
}
