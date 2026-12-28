import { useEffect, useId, useRef } from 'react'

type HowToPlayProps = {
  onClose: () => void
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    closeRef.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
        ),
      ]
      if (focusable.length === 0) return
      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previouslyFocused?.focus()
    }
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId}>How to Play</h2>
        <ol>
          <li>
            One person hosts. Tap <strong>Create a game</strong>, choose the setup, then share the
            QR code or invite link.
          </li>
          <li>
            Everyone else taps <strong>Join a game</strong> or opens that link on their own phone.
            You can also pass one phone around the table.
          </li>
          <li>
            Each player picks a unique seat number and secretly peeks at their card. Crew sees the
            word. The Imposter does not.
          </li>
          <li>Hide the card before anyone else can see it. This is a trust exercise with snacks.</li>
          <li>The starter gives a one-word clue. Go around the circle. No speeches.</li>
          <li>
            Discuss, accuse, and vote. The Imposter can try one final guess at the word. Then reveal
            the answer together.
          </li>
          <li>
            Crew wins if they catch the Imposter and the Imposter misses the word. The Imposter wins
            by blending in or guessing the word.
          </li>
          <li>Hit Next Round for a fresh word and a newly sneaky Imposter.</li>
        </ol>
        <p className="lede">
          Imposters may get a category hint so they can bluff with style. Turn it off if your group
          prefers pure chaos.
        </p>
        <button
          ref={closeRef}
          type="button"
          className="btn btn-primary btn-block"
          onClick={onClose}
        >
          Got it, let’s be suspicious
        </button>
      </div>
    </div>
  )
}
