import { useEffect, useState } from 'react'

type TimerProps = {
  seconds: number
}

export function Timer({ seconds }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          setRunning(false)
          return 0
        }
        return value - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const minutes = Math.floor(remaining / 60)
  const secs = String(remaining % 60).padStart(2, '0')

  return (
    <div className="panel stack">
      <div className="timer">
        {minutes}:{secs}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>
        {remaining === 0 ? 'Time. Point fingers politely.' : 'Optional chaos clock'}
      </p>
      <div className="row">
        <button
          type="button"
          className="btn btn-teal"
          onClick={() => setRunning((value) => !value)}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setRunning(false)
            setRemaining(seconds)
          }}
        >
          Reset
        </button>
      </div>
    </div>
  )
}
