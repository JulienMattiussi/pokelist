interface Props<T extends string> {
  label: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
}

/** One choice among a few, all of them visible. */
export function Choice<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {(Object.keys(options) as T[]).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="min-h-11 rounded-full border-2 border-line bg-surface px-4 font-bold aria-pressed:border-sun-dark aria-pressed:bg-sun aria-pressed:text-on-sun"
        >
          {options[option]}
        </button>
      ))}
    </div>
  )
}
