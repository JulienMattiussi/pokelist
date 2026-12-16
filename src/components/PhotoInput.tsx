import { useRef } from 'react'
import { Button } from './Button'

interface Props {
  label: string
  /** Opens the camera at once on a phone, where the other one opens the gallery. */
  camera?: boolean
  onPick: (file: File) => Promise<void>
}

export function PhotoInput({ label, camera = false, onPick }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button look={camera ? 'primary' : 'secondary'} onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        aria-label={`Fichier : ${label.toLowerCase()}`}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void onPick(file)
        }}
      />
    </>
  )
}
