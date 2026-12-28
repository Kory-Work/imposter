import { useEffect, useRef, useState } from 'react'
import type { SeatView } from '../engine/game.ts'
import { crewFlavor, imposterFlavor } from '../copy.ts'

type RevealCardProps = {
  view: SeatView
  gameCode: string
  onHiddenContinue?: () => void
  continueLabel?: string
}

export function RevealCard({
  view,
  gameCode,
  onHiddenContinue,
  continueLabel = 'Card is hidden — continue',
}: RevealCardProps) {
  const [revealed, setRevealed] = useState(false)
  const [hasPeeked, setHasPeeked] = useState(false)
  const lockedRef = useRef(false)
  const holdStarted = useRef<number | null>(null)
  const readyAt = useRef(Number.POSITIVE_INFINITY)

  useEffect(() => {
    readyAt.current = Date.now() + 400
  }, [])

  useEffect(() => {
    const hideIfBackgrounded = () => {
      if (document.visibilityState !== 'visible') {
        lockedRef.current = false
        holdStarted.current = null
        setRevealed(false)
      }
    }
    document.addEventListener('visibilitychange', hideIfBackgrounded)
    window.addEventListener('pagehide', hideIfBackgrounded)
    return () => {
      document.removeEventListener('visibilitychange', hideIfBackgrounded)
      window.removeEventListener('pagehide', hideIfBackgrounded)
    }
  }, [])

  const show = () => {
    setRevealed(true)
    setHasPeeked(true)
  }

  const hide = () => {
    lockedRef.current = false
    setRevealed(false)
  }

  const toggleLocked = () => {
    if (revealed && lockedRef.current) {
      hide()
      return
    }
    lockedRef.current = true
    show()
  }

  return (
    <div className="stack">
      <button
        type="button"
        className={`privacy-card ${revealed ? 'revealed-card' : 'hidden-card'}`}
        aria-pressed={revealed}
        aria-label={
          revealed
            ? 'Secret card revealed. Activate to hide it.'
            : 'Secret card hidden. Hold or activate to peek.'
        }
        onPointerDown={(event) => {
          event.preventDefault()
          if (Date.now() < readyAt.current) return
          holdStarted.current = Date.now()
          show()
        }}
        onPointerUp={() => {
          const started = holdStarted.current
          holdStarted.current = null
          if (started && Date.now() - started < 220) {
            lockedRef.current = true
            show()
            return
          }
          if (!lockedRef.current) hide()
        }}
        onPointerCancel={hide}
        onPointerLeave={() => {
          if (!lockedRef.current) hide()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            toggleLocked()
          }
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {revealed ? (
          view.isImposter ? (
            <>
              <span className="privacy-kicker">Player {view.seat}</span>
              <p className="secret-word">IMPOSTER</p>
              {view.hintEnabled ? (
                <p>Category hint: {view.categoryLabel}</p>
              ) : (
                <p>No hint. Just vibes and panic.</p>
              )}
              <p>{imposterFlavor(gameCode, view.roundNumber)}</p>
            </>
          ) : (
            <>
              <span className="privacy-kicker">{view.categoryLabel}</span>
              <p className="secret-word">{view.word}</p>
              <p>{crewFlavor(gameCode, view.roundNumber)}</p>
            </>
          )
        ) : (
          <>
            <span className="privacy-kicker">Player {view.seat}</span>
            <p className="secret-word">Hold to peek</p>
            <p>Or tap to lock it open, then hide it before anyone gets nosy.</p>
          </>
        )}
      </button>

      {revealed ? (
        <button type="button" className="btn btn-secondary btn-block" onClick={hide}>
          Hide card
        </button>
      ) : null}

      {hasPeeked && !revealed && onHiddenContinue ? (
        <button type="button" className="btn btn-primary btn-block" onClick={onHiddenContinue}>
          {continueLabel}
        </button>
      ) : (
        <p className="hint">Keep this screen tilted toward you. Shoulder surfers are the real imposters.</p>
      )}
    </div>
  )
}
