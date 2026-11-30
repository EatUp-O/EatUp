import { useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'

const confirmTimeoutMs = 4000

type ConfirmButtonProps = {
  /** Accessible name before the first tap, for buttons that show only an icon. */
  label?: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
  className: string
  armedClassName: string
  children: ReactNode
}

/** Asks before acting: the first tap turns the button into its confirm label, and only a second tap acts. */
export function ConfirmButton({ label, confirmLabel, onConfirm, disabled, className, armedClassName, children }: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useDisarm(armed, button, setArmed)

  const tap = () => {
    if (!armed) return setArmed(true)
    setArmed(false)
    onConfirm()
  }

  return (
    <button ref={button} type="button" className={armed ? armedClassName : className} aria-label={armed ? undefined : label}
      disabled={disabled} onClick={tap} onBlur={() => setArmed(false)} onKeyDown={(e) => e.key === 'Escape' && setArmed(false)}>
      {armed ? confirmLabel : children}
    </button>
  )
}

// Touch browsers don't always move focus on a tap, so blur alone wouldn't notice a tap elsewhere.
function useDisarm(armed: boolean, button: RefObject<HTMLButtonElement | null>, setArmed: Dispatch<SetStateAction<boolean>>) {
  useEffect(() => {
    if (!armed) return
    const disarm = () => setArmed(false)
    const disarmOutside = (e: PointerEvent) => {
      if (!button.current?.contains(e.target as Node)) disarm()
    }
    const timer = setTimeout(disarm, confirmTimeoutMs)
    document.addEventListener('pointerdown', disarmOutside, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerdown', disarmOutside, true)
    }
  }, [armed, button, setArmed])
}
