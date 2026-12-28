type StepperProps = {
  label: string
  value: number
  min: number
  max?: number
  onChange: (value: number) => void
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const clamp = (next: number) => {
    const floored = Number.isFinite(next) ? Math.floor(next) : min
    const lower = Math.max(min, floored)
    return max === undefined ? lower : Math.min(max, lower)
  }

  return (
    <div>
      <div className="label">
        <span>{label}</span>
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
          inputMode="numeric"
          aria-label={label}
          value={value}
          onChange={(event) => {
            const parsed = Number(event.target.value)
            if (event.target.value === '') return
            onChange(clamp(parsed))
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
