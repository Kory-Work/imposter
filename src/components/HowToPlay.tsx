type HowToPlayProps = {
  onClose: () => void
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-play-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="how-to-play-title">How to Play</h2>
        <ol>
          <li>Pick a mode: everyone on their own phone, or pass one phone around.</li>
          <li>Each player secretly peeks at their card. Crew sees the word. The Imposter does not.</li>
          <li>Hide the card before anyone else can see it. This is a trust exercise with snacks.</li>
          <li>The starter gives a one-word clue. Go around the circle. No speeches.</li>
          <li>Discuss, accuse, and vote. Then reveal the word and the Imposter.</li>
          <li>Hit Next Round for a fresh word and a newly sneaky Imposter.</li>
        </ol>
        <p className="lede">
          Imposters may get a category hint so they can bluff with style. Turn it off if your group prefers pure chaos.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
          Got it, let’s be suspicious
        </button>
      </div>
    </div>
  )
}
