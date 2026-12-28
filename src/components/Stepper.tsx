import { useState } from 'react'

type StepperProps = {
  label: string
  value: number
  min: number
  max?: number
  onChange: (value: number) => void
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const [draft, setDraft] = useState(String(value))
  const [seenValue, setSeenValue] = useState(value)

  if (value !== seenValue) {
    setSeenValue(value)
    setDraft(String(value))
  }

  const clamp = (next: number) => {
    const floored = Number.isFinite(next) ? Math.floor(next) : min
    const lower = Math.max(min, floored)
    return max === undefined ? lower : Math.min(max, lower)
  }

  const commit = () => {
    const next = draft.trim() === '' ? value : clamp(Number(draft))
    setDraft(String(next))
    if (next !== value) onChange(next)
  }

  const inputId = `${label.toLowerCase().replace(/\s+/g, '-')}-count`

  return (
    <div>
      <div className="label">
        <label htmlFor={inputId}>{label}</label>
        <span className="meta">{max === undefined ? `${min}+` : `${min}–${max}`}</span>
      </div>
      <div className="stepper">
        <button
          type="button"
          className="btn btn-ghost"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(clamp(value - 1))}
        >
          −
        </button>
        <input
          id={inputId}
          inputMode="numeric"
          aria-label={label}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
        <button
          type="button"
          className="btn btn-ghost"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(clamp(value + 1))}
        >
          +
        </button>
      </div>
    </div>
  )
}
