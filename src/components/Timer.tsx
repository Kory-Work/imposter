import { useEffect, useState } from 'react'

type TimerProps = {
  seconds: number
  endsAt: number | null
  pausedRemaining: number
  onEndsAt: (value: number | null) => void
  onPausedRemaining: (value: number) => void
}

export function Timer({
  seconds,
  endsAt,
  pausedRemaining,
  onEndsAt,
  onPausedRemaining,
}: TimerProps) {
  const [now, setNow] = useState(() => Date.now())
  const remaining = endsAt
    ? Math.max(0, Math.ceil((endsAt - now) / 1000))
    : pausedRemaining
  const running = endsAt !== null && remaining > 0

  useEffect(() => {
    if (!endsAt) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [endsAt])

  useEffect(() => {
    if (endsAt && remaining === 0) {
      onEndsAt(null)
      onPausedRemaining(0)
    }
  }, [endsAt, remaining, onEndsAt, onPausedRemaining])

  const minutes = Math.floor(remaining / 60)
  const secs = String(remaining % 60).padStart(2, '0')

  return (
    <div className="panel stack">
      <div className="timer" aria-live="polite">
        {minutes}:{secs}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>
        {remaining === 0 ? 'Time. Point fingers politely.' : 'Optional chaos clock'}
      </p>
      <div className="row">
        <button
          type="button"
          className="btn btn-teal"
          onClick={() => {
            if (running) {
              onPausedRemaining(remaining)
              onEndsAt(null)
              return
            }
            const startFrom = remaining === 0 ? seconds : remaining
            onPausedRemaining(startFrom)
            setNow(Date.now())
            onEndsAt(Date.now() + startFrom * 1000)
          }}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            onEndsAt(null)
            onPausedRemaining(seconds)
          }}
        >
          Reset
        </button>
      </div>
    </div>
  )
}
