import { useEffect, useMemo, useState } from 'react'
import { HowToPlay } from './components/HowToPlay.tsx'
import { QrShare } from './components/QrShare.tsx'
import { RevealCard } from './components/RevealCard.tsx'
import { Stepper } from './components/Stepper.tsx'
import { Timer } from './components/Timer.tsx'
import { startFlavor } from './copy.ts'
import {
  DEFAULT_IMPOSTERS,
  DEFAULT_PLAYERS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type GameConfig,
  clampImposterCount,
  clampPlayerCount,
  createDefaultConfig,
  dealRound,
  formatSeatList,
  generateGameCode,
  maxImposterCount,
  viewForSeat,
} from './engine/game.ts'
import { buildShareUrl, parseGameSearch, parseShareInput } from './engine/url.ts'
import {
  CATEGORY_OPTIONS,
  type CategoryId,
  parseCustomWords,
} from './engine/words.ts'

type Mode = 'sync' | 'pass'

type SetupDraft = {
  playerCount: number
  imposterCount: number
  categoryId: CategoryId
  customWordsText: string
  hintEnabled: boolean
}

type Screen =
  | { name: 'home' }
  | { name: 'join' }
  | { name: 'setup'; mode: Mode }
  | { name: 'lobby'; config: GameConfig; roundNumber: number }
  | { name: 'seats'; config: GameConfig; roundNumber: number }
  | { name: 'reveal'; config: GameConfig; roundNumber: number; seat: number }
  | { name: 'play'; config: GameConfig; roundNumber: number; seat: number }
  | {
      name: 'pass'
      config: GameConfig
      roundNumber: number
      seat: number
      phase: 'handoff' | 'reveal' | 'discuss'
    }

const SETUP_KEY = 'imposter-setup'
const SEAT_KEY = 'imposter-seat'
const PASS_KEY = 'imposter-pass'

function loadDraft(): SetupDraft {
  try {
    const raw = localStorage.getItem(SETUP_KEY)
    if (!raw) throw new Error('missing')
    const parsed = JSON.parse(raw) as SetupDraft
    const playerCount = clampPlayerCount(parsed.playerCount ?? DEFAULT_PLAYERS)
    return {
      playerCount,
      imposterCount: clampImposterCount(
        parsed.imposterCount ?? DEFAULT_IMPOSTERS,
        playerCount,
      ),
      categoryId: parsed.categoryId ?? 'mix',
      customWordsText: parsed.customWordsText ?? '',
      hintEnabled: parsed.hintEnabled ?? true,
    }
  } catch {
    return {
      playerCount: DEFAULT_PLAYERS,
      imposterCount: DEFAULT_IMPOSTERS,
      categoryId: 'mix',
      customWordsText: '',
      hintEnabled: true,
    }
  }
}

function saveDraft(draft: SetupDraft) {
  localStorage.setItem(SETUP_KEY, JSON.stringify(draft))
}

function seatStorageKey(code: string) {
  return `${SEAT_KEY}:${code}`
}

function writeUrl(config: GameConfig, roundNumber: number) {
  const url = buildShareUrl(config, roundNumber)
  window.history.replaceState({}, '', url)
}

function clearUrl() {
  window.history.replaceState({}, '', window.location.pathname)
}

function loadPassScreen(): Screen {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PASS_KEY) ?? 'null') as Extract<
      Screen,
      { name: 'pass' }
    > | null
    if (saved?.name === 'pass' && saved.config && saved.seat >= 1) {
      const playerCount = clampPlayerCount(saved.config.playerCount)
      return {
        ...saved,
        config: { ...saved.config, playerCount },
        seat: Math.min(saved.seat, playerCount),
      }
    }
  } catch {
    return { name: 'home' }
  }
  return { name: 'home' }
}

function screenFromLocation(): Screen {
  const parsed = parseGameSearch(window.location.search)
  if (!parsed) return loadPassScreen()
  const savedSeat = Number(sessionStorage.getItem(seatStorageKey(parsed.config.gameCode)))
  if (savedSeat >= 1 && savedSeat <= parsed.config.playerCount) {
    return {
      name: 'play',
      config: parsed.config,
      roundNumber: parsed.roundNumber,
      seat: savedSeat,
    }
  }
  return {
    name: 'seats',
    config: parsed.config,
    roundNumber: parsed.roundNumber,
  }
}

export default function App() {
  const [draft, setDraft] = useState<SetupDraft>(() => loadDraft())
  const [screen, setScreen] = useState<Screen>(() => screenFromLocation())
  const [howTo, setHowTo] = useState(false)
  const [joinValue, setJoinValue] = useState('')
  const [joinError, setJoinError] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [showLink, setShowLink] = useState(false)
  const [confirmReveal, setConfirmReveal] = useState(false)
  const [answerOpen, setAnswerOpen] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null)

  useEffect(() => {
    saveDraft(draft)
  }, [draft])

  useEffect(() => {
    if (screen.name === 'pass') {
      sessionStorage.setItem(PASS_KEY, JSON.stringify(screen))
    } else {
      sessionStorage.removeItem(PASS_KEY)
    }
  }, [screen])

  const round = useMemo(() => {
    if (
      screen.name === 'reveal' ||
      screen.name === 'play' ||
      screen.name === 'pass' ||
      screen.name === 'lobby' ||
      screen.name === 'seats'
    ) {
      return dealRound(screen.config, screen.roundNumber)
    }
    return null
  }, [screen])

  const updateDraft = (patch: Partial<SetupDraft>) => {
    setDraft((current) => {
      const playerCount = clampPlayerCount(patch.playerCount ?? current.playerCount)
      return {
        ...current,
        ...patch,
        playerCount,
        imposterCount: clampImposterCount(
          patch.imposterCount ?? current.imposterCount,
          playerCount,
        ),
      }
    })
  }

  const startGame = (mode: Mode) => {
    const customWords = parseCustomWords(draft.customWordsText)
    if (draft.categoryId === 'custom' && customWords.length < 3) {
      return
    }
    const config = createDefaultConfig({
      gameCode: generateGameCode(),
      playerCount: draft.playerCount,
      imposterCount: draft.imposterCount,
      categoryId: draft.categoryId,
      customWords,
      hintEnabled: draft.hintEnabled,
    })
    setConfirmReveal(false)
    setAnswerOpen(false)
    setTimerSeconds(null)
    if (mode === 'sync') {
      writeUrl(config, 1)
      setScreen({ name: 'lobby', config, roundNumber: 1 })
      return
    }
    clearUrl()
    setScreen({
      name: 'pass',
      config,
      roundNumber: 1,
      seat: 1,
      phase: 'handoff',
    })
  }

  const goHome = () => {
    clearUrl()
    setConfirmReveal(false)
    setAnswerOpen(false)
    setScreen({ name: 'home' })
  }

  const nextRound = (config: GameConfig, roundNumber: number, mode: Mode, seat?: number) => {
    const next = roundNumber + 1
    setConfirmReveal(false)
    setAnswerOpen(false)
    setTimerSeconds(null)
    if (mode === 'sync') {
      writeUrl(config, next)
      setScreen({ name: 'reveal', config, roundNumber: next, seat: seat ?? 1 })
      return
    }
    setScreen({
      name: 'pass',
      config,
      roundNumber: next,
      seat: 1,
      phase: 'handoff',
    })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">?</div>
          <div>
            <h1>Imposter</h1>
            <p>Family chaos, zero servers</p>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => setHowTo(true)}>
          How to Play
        </button>
      </header>

      {screen.name === 'home' ? (
        <main className="stack">
          <h2 className="screen-title">Who’s bluffing at game night?</h2>
          <p className="lede">
            One secret word. A sneaky Imposter. Big clues, bigger accusations. Ready in about as long as it takes to find the good snacks.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => setScreen({ name: 'setup', mode: 'sync' })}
          >
            Synced Phones
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => setScreen({ name: 'setup', mode: 'pass' })}
          >
            Pass One Phone
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              setJoinError('')
              setScreen({ name: 'join' })
            }}
          >
            Join with a link
          </button>
        </main>
      ) : null}

      {screen.name === 'join' ? (
        <main className="stack">
          <h2 className="screen-title">Crash the party</h2>
          <p className="lede">Paste the host’s link. The game code alone is not enough — the link carries the whole setup.</p>
          <textarea
            className="textarea"
            value={joinValue}
            onChange={(event) => setJoinValue(event.target.value)}
            placeholder="https://…/?mode=sync&code=KITE…"
          />
          {joinError ? <p className="error">{joinError}</p> : null}
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              const parsed = parseShareInput(joinValue)
              if (!parsed) {
                setJoinError('That link looks incomplete. Ask the host to resend it.')
                return
              }
              writeUrl(parsed.config, parsed.roundNumber)
              setScreen({
                name: 'seats',
                config: parsed.config,
                roundNumber: parsed.roundNumber,
              })
            }}
          >
            Join game
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={goHome}>
            Back
          </button>
        </main>
      ) : null}

      {screen.name === 'setup' ? (
        <main className="stack">
          <h2 className="screen-title">
            {screen.mode === 'sync' ? 'Host a synced game' : 'Pass & play setup'}
          </h2>
          <p className="lede">
            {screen.mode === 'sync'
              ? 'Everyone opens the same link. Phones agree on the word with math, not Wi-Fi drama.'
              : 'One phone. Many secrets. Pass it like you mean it.'}
          </p>
          <section className="panel stack">
            <Stepper
              label="Players"
              value={draft.playerCount}
              min={MIN_PLAYERS}
              max={MAX_PLAYERS}
              onChange={(playerCount) => updateDraft({ playerCount })}
            />
            <Stepper
              label="Imposters"
              value={draft.imposterCount}
              min={1}
              max={maxImposterCount(draft.playerCount)}
              onChange={(imposterCount) => updateDraft({ imposterCount })}
            />
            <div>
              <div className="label">
                <span>Category</span>
              </div>
              <div className="chips">
                {CATEGORY_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="chip"
                    aria-pressed={draft.categoryId === option.id}
                    onClick={() => updateDraft({ categoryId: option.id })}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            {draft.categoryId === 'custom' ? (
              <div>
                <div className="label">
                  <span>Custom words</span>
                  <span className="meta">3+ please</span>
                </div>
                <textarea
                  className="textarea"
                  value={draft.customWordsText}
                  onChange={(event) => updateDraft({ customWordsText: event.target.value })}
                  placeholder="Lake house, Uncle Bob, Bingo night"
                />
              </div>
            ) : null}
            <div className="toggle">
              <div>
                <strong>Show category hint to Imposter</strong>
                <p className="hint">Default on, so bluffing stays fun and fair.</p>
              </div>
              <button
                type="button"
                className="switch"
                role="switch"
                aria-checked={draft.hintEnabled}
                onClick={() => updateDraft({ hintEnabled: !draft.hintEnabled })}
              />
            </div>
          </section>
          {draft.categoryId === 'custom' && parseCustomWords(draft.customWordsText).length < 3 ? (
            <p className="error">Add at least 3 custom words, separated by commas or new lines.</p>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={
              draft.categoryId === 'custom' && parseCustomWords(draft.customWordsText).length < 3
            }
            onClick={() => startGame(screen.mode)}
          >
            {screen.mode === 'sync' ? 'Create game' : 'Start passing'}
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={goHome}>
            Back
          </button>
        </main>
      ) : null}

      {screen.name === 'lobby' && round ? (
        <Lobby
          config={screen.config}
          roundNumber={screen.roundNumber}
          copied={copied}
          copyFailed={copyFailed}
          showLink={showLink}
          onToggleLink={() => setShowLink((value) => !value)}
          onCopy={async () => {
            try {
              await navigator.clipboard.writeText(buildShareUrl(screen.config, screen.roundNumber))
              setCopyFailed(false)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1600)
            } catch {
              setCopyFailed(true)
              setShowLink(true)
            }
          }}
          onPickSeat={() =>
            setScreen({
              name: 'seats',
              config: screen.config,
              roundNumber: screen.roundNumber,
            })
          }
          onHome={goHome}
        />
      ) : null}

      {screen.name === 'seats' ? (
        <main className="stack">
          <h2 className="screen-title">Pick your seat</h2>
          <p className="lede">
            Game {screen.config.gameCode} · Round {screen.roundNumber} · {screen.config.playerCount} players.
            Sit where you actually sat. Or lie. We’re not cops.
          </p>
          <div className="seat-grid">
            {Array.from({ length: screen.config.playerCount }, (_, index) => index + 1).map(
              (seat) => (
                <button
                  key={seat}
                  type="button"
                  className="seat"
                  onClick={() => {
                    sessionStorage.setItem(seatStorageKey(screen.config.gameCode), String(seat))
                    setScreen({
                      name: 'reveal',
                      config: screen.config,
                      roundNumber: screen.roundNumber,
                      seat,
                    })
                  }}
                >
                  Player {seat}
                </button>
              ),
            )}
          </div>
          <button type="button" className="btn btn-ghost btn-block" onClick={goHome}>
            Leave game
          </button>
        </main>
      ) : null}

      {screen.name === 'reveal' && round ? (
        <main className="stack">
          <h2 className="screen-title">Secret card</h2>
          <RevealCard
            view={viewForSeat(screen.config, round, screen.seat)}
            gameCode={screen.config.gameCode}
            onHiddenContinue={() =>
              setScreen({
                name: 'play',
                config: screen.config,
                roundNumber: screen.roundNumber,
                seat: screen.seat,
              })
            }
          />
          <button type="button" className="btn btn-ghost btn-block" onClick={goHome}>
            Leave game
          </button>
        </main>
      ) : null}

      {screen.name === 'play' && round ? (
        <main className="stack">
          <p className="meta">
            Game {screen.config.gameCode} · Round {screen.roundNumber} · You are Player {screen.seat}
          </p>
          <div className="banner">
            <span>Starts first</span>
            <strong>Player {round.starterSeat}</strong>
            <p>{startFlavor(screen.config.gameCode, screen.roundNumber)}</p>
          </div>
          <p className="lede">
            Give one-word clues, then vote. When the arguing gets fancy, reveal the answer together.
          </p>
          <div className="chips">
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === 120}
              onClick={() => setTimerSeconds(120)}
            >
              2 min
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === 180}
              onClick={() => setTimerSeconds(180)}
            >
              3 min
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === null}
              onClick={() => setTimerSeconds(null)}
            >
              No timer
            </button>
          </div>
          {timerSeconds ? <Timer key={timerSeconds} seconds={timerSeconds} /> : null}
          {answerOpen ? (
            <section className="panel stack">
              <p className="privacy-kicker">The truth, finally</p>
              <p className="secret-word" style={{ color: 'var(--gold)' }}>
                {round.word}
              </p>
              <p>
                {round.imposterSeats.length > 1 ? 'Imposters' : 'Imposter'}:{' '}
                {formatSeatList(round.imposterSeats)}
              </p>
            </section>
          ) : confirmReveal ? (
            <section className="panel stack">
              <p>Everyone ready? This spills the word and the Imposter.</p>
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  setAnswerOpen(true)
                  setConfirmReveal(false)
                }}
              >
                Yes, reveal it
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => setConfirmReveal(false)}
              >
                Not yet
              </button>
            </section>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => setConfirmReveal(true)}
            >
              Reveal Answer
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() =>
              setScreen({
                name: 'reveal',
                config: screen.config,
                roundNumber: screen.roundNumber,
                seat: screen.seat,
              })
            }
          >
            Peek at my card again
          </button>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => nextRound(screen.config, screen.roundNumber, 'sync', screen.seat)}
          >
            Next Round
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={goHome}>
            Leave game
          </button>
          <p className="hint">Everyone tap Next Round together so the table stays on the same word.</p>
        </main>
      ) : null}

      {screen.name === 'pass' && round ? (
        <PassPlay
          screen={screen}
          roundWord={round.word}
          categoryLabel={round.categoryLabel}
          imposterSeats={round.imposterSeats}
          starterSeat={round.starterSeat}
          answerOpen={answerOpen}
          confirmReveal={confirmReveal}
          timerSeconds={timerSeconds}
          onTimer={setTimerSeconds}
          onConfirm={() => setConfirmReveal(true)}
          onCancelConfirm={() => setConfirmReveal(false)}
          onRevealAnswer={() => {
            setAnswerOpen(true)
            setConfirmReveal(false)
          }}
          onHandoffReady={() =>
            setScreen({ ...screen, phase: 'reveal' })
          }
          onCardHidden={() => {
            if (screen.seat >= screen.config.playerCount) {
              setScreen({ ...screen, phase: 'discuss' })
              return
            }
            setScreen({ ...screen, seat: screen.seat + 1, phase: 'handoff' })
          }}
          onNextRound={() => nextRound(screen.config, screen.roundNumber, 'pass')}
          onHome={goHome}
        />
      ) : null}

      {howTo ? <HowToPlay onClose={() => setHowTo(false)} /> : null}
    </div>
  )
}

function Lobby({
  config,
  roundNumber,
  copied,
  copyFailed,
  showLink,
  onCopy,
  onToggleLink,
  onPickSeat,
  onHome,
}: {
  config: GameConfig
  roundNumber: number
  copied: boolean
  copyFailed: boolean
  showLink: boolean
  onCopy: () => void
  onToggleLink: () => void
  onPickSeat: () => void
  onHome: () => void
}) {
  const url = buildShareUrl(config, roundNumber)
  return (
    <main className="stack">
      <h2 className="screen-title">Gather the phones</h2>
      <p className="lede">Scan the QR code or copy the link to share with everyone.</p>
      <p className="code-pill">{config.gameCode}</p>
      <QrShare url={url} />
      {copied ? <p className="copied">Link copied. You’re welcome.</p> : null}
      {copyFailed ? <p className="error">Couldn’t copy. The link is below.</p> : null}
      <button type="button" className="btn btn-secondary btn-block" onClick={onCopy}>
        Copy link
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onToggleLink}>
        {showLink ? 'Hide full link' : 'Show full link'}
      </button>
      {showLink ? (
        <p className="hint" style={{ wordBreak: 'break-all' }}>
          {url}
        </p>
      ) : null}
      <p className="meta">
        {config.playerCount} players · {config.imposterCount}{' '}
        {config.imposterCount === 1 ? 'imposter' : 'imposters'} ·{' '}
        {config.categoryId === 'custom'
          ? `${config.customWords.length} custom words`
          : CATEGORY_OPTIONS.find((option) => option.id === config.categoryId)?.label}
      </p>
      <button type="button" className="btn btn-primary btn-block" onClick={onPickSeat}>
        Pick my seat
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onHome}>
        Cancel
      </button>
    </main>
  )
}

function PassPlay({
  screen,
  roundWord,
  categoryLabel,
  imposterSeats,
  starterSeat,
  answerOpen,
  confirmReveal,
  timerSeconds,
  onTimer,
  onConfirm,
  onCancelConfirm,
  onRevealAnswer,
  onHandoffReady,
  onCardHidden,
  onNextRound,
  onHome,
}: {
  screen: Extract<Screen, { name: 'pass' }>
  roundWord: string
  categoryLabel: string
  imposterSeats: number[]
  starterSeat: number
  answerOpen: boolean
  confirmReveal: boolean
  timerSeconds: number | null
  onTimer: (value: number | null) => void
  onConfirm: () => void
  onCancelConfirm: () => void
  onRevealAnswer: () => void
  onHandoffReady: () => void
  onCardHidden: () => void
  onNextRound: () => void
  onHome: () => void
}) {
  if (screen.phase === 'handoff') {
    return (
      <main className="stack">
        <h2 className="screen-title">Pass phone to Player {screen.seat}</h2>
        <p className="lede">
          Round {screen.roundNumber}. Everyone else, look at a wall or each other suspiciously.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={onHandoffReady}>
          I’m Player {screen.seat}
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={onHome}>
          End game
        </button>
      </main>
    )
  }

  if (screen.phase === 'reveal') {
    return (
      <main className="stack">
        <h2 className="screen-title">Player {screen.seat}, peek</h2>
        <RevealCard
          view={viewForSeat(
            screen.config,
            {
              roundNumber: screen.roundNumber,
              word: roundWord,
              categoryLabel,
              imposterSeats,
              starterSeat,
            },
            screen.seat,
          )}
          gameCode={screen.config.gameCode}
          continueLabel={
            screen.seat >= screen.config.playerCount
              ? 'Hide card — start discussion'
              : `Hide card — pass to Player ${screen.seat + 1}`
          }
          onHiddenContinue={onCardHidden}
        />
      </main>
    )
  }

  return (
    <main className="stack">
      <h2 className="screen-title">Discuss & Vote</h2>
      <div className="banner">
        <span>Starts first</span>
        <strong>Player {starterSeat}</strong>
        <p>{startFlavor(screen.config.gameCode, screen.roundNumber)}</p>
      </div>
      <div className="chips">
        <button type="button" className="chip" aria-pressed={timerSeconds === 120} onClick={() => onTimer(120)}>
          2 min
        </button>
        <button type="button" className="chip" aria-pressed={timerSeconds === 180} onClick={() => onTimer(180)}>
          3 min
        </button>
        <button type="button" className="chip" aria-pressed={timerSeconds === null} onClick={() => onTimer(null)}>
          No timer
        </button>
      </div>
      {timerSeconds ? <Timer key={timerSeconds} seconds={timerSeconds} /> : null}
      {answerOpen ? (
        <section className="panel stack">
          <p className="secret-word" style={{ color: 'var(--gold)' }}>
            {roundWord}
          </p>
          <p>
            Category: {categoryLabel}
          </p>
          <p>
            {imposterSeats.length > 1 ? 'Imposters' : 'Imposter'}: {formatSeatList(imposterSeats)}
          </p>
        </section>
      ) : confirmReveal ? (
        <section className="panel stack">
          <p>Ready to unmask the chaos?</p>
          <button type="button" className="btn btn-secondary btn-block" onClick={onRevealAnswer}>
            Yes, reveal Imposter
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={onCancelConfirm}>
            Keep arguing
          </button>
        </section>
      ) : (
        <button type="button" className="btn btn-secondary btn-block" onClick={onConfirm}>
          Reveal Imposter
        </button>
      )}
      <button type="button" className="btn btn-primary btn-block" onClick={onNextRound}>
        Next Round
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onHome}>
        End game
      </button>
    </main>
  )
}
