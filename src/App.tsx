import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog.tsx'
import { HowToPlay } from './components/HowToPlay.tsx'
import { QrShare } from './components/QrShare.tsx'
import { RevealCard } from './components/RevealCard.tsx'
import { Stepper } from './components/Stepper.tsx'
import { Timer } from './components/Timer.tsx'
import { startFlavor } from './copy.ts'
import {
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
import {
  buildShareUrl,
  inviteProblem,
  isInviteAttempt,
  parseGameSearch,
  parseShareInput,
} from './engine/url.ts'
import {
  CATEGORY_OPTIONS,
  MAX_CUSTOM_CATEGORY_LENGTH,
  MAX_CUSTOM_WORD_LENGTH,
  type CategoryId,
  parseCustomWords,
} from './engine/words.ts'
import {
  type Mode,
  type PassPhase,
  type SavedGame,
  type SetupDraft,
  clearPlayerName,
  clearSavedGame,
  clearSeat,
  loadDraft,
  loadPlayerName,
  loadSavedGame,
  loadSeat,
  saveDraft,
  saveGame,
  savePlayerName,
  saveSeat,
} from './session.ts'
import { copyText, shareInvite } from './share.ts'

type Screen =
  | { name: 'home' }
  | { name: 'join' }
  | { name: 'invalid'; reason: string }
  | { name: 'setup'; mode: Mode }
  | { name: 'lobby'; config: GameConfig; roundNumber: number }
  | { name: 'seats'; config: GameConfig; roundNumber: number }
  | { name: 'seatConfirm'; config: GameConfig; roundNumber: number; seat: number }
  | { name: 'reveal'; config: GameConfig; roundNumber: number; seat: number }
  | { name: 'play'; config: GameConfig; roundNumber: number; seat: number }
  | {
      name: 'pass'
      config: GameConfig
      roundNumber: number
      seat: number
      phase: PassPhase
    }

type HistoryState = { screen: Screen }

const ACTIVE_SCREENS = new Set([
  'lobby',
  'seats',
  'seatConfirm',
  'reveal',
  'play',
  'pass',
])

function isActiveGame(screen: Screen): boolean {
  return ACTIVE_SCREENS.has(screen.name)
}

function titleFor(screen: Screen): string {
  switch (screen.name) {
    case 'home':
      return 'Imposter — Family Party Game'
    case 'join':
      return 'Join a game — Imposter'
    case 'invalid':
      return 'Invite problem — Imposter'
    case 'setup':
      return screen.mode === 'sync' ? 'Create a game — Imposter' : 'Pass one phone — Imposter'
    case 'lobby':
      return 'Invite everyone — Imposter'
    case 'seats':
    case 'seatConfirm':
      return 'Pick your seat — Imposter'
    case 'reveal':
      return 'Secret card — Imposter'
    case 'play':
      return `Round ${screen.roundNumber} — Imposter`
    case 'pass':
      return screen.phase === 'discuss'
        ? `Round ${screen.roundNumber} — Imposter`
        : 'Pass the phone — Imposter'
  }
}

function urlFor(screen: Screen): string {
  if (
    screen.name === 'lobby' ||
    screen.name === 'seats' ||
    screen.name === 'seatConfirm' ||
    screen.name === 'reveal' ||
    screen.name === 'play'
  ) {
    return buildShareUrl(screen.config, screen.roundNumber)
  }
  if (screen.name === 'setup') return `/?setup=${screen.mode}`
  if (screen.name === 'join') return '/?join=1'
  return window.location.pathname || '/'
}

function savedFromScreen(screen: Screen, playerName: string, answerOpen: boolean): SavedGame | null {
  if (screen.name === 'pass') {
    return {
      mode: 'pass',
      config: screen.config,
      roundNumber: screen.roundNumber,
      seat: screen.seat,
      screen: 'pass',
      passPhase: screen.phase,
      playerName,
      answerOpen,
    }
  }
  if (
    screen.name === 'lobby' ||
    screen.name === 'seats' ||
    screen.name === 'seatConfirm' ||
    screen.name === 'reveal' ||
    screen.name === 'play'
  ) {
    return {
      mode: 'sync',
      config: screen.config,
      roundNumber: screen.roundNumber,
      seat: 'seat' in screen ? screen.seat : null,
      screen: screen.name,
      playerName,
      answerOpen,
    }
  }
  return null
}

function screenFromSaved(saved: SavedGame): Screen {
  if (saved.mode === 'pass') {
    return {
      name: 'pass',
      config: saved.config,
      roundNumber: saved.roundNumber,
      seat: saved.seat ?? 1,
      phase: saved.passPhase ?? 'handoff',
    }
  }
  if (saved.screen === 'lobby') {
    return { name: 'lobby', config: saved.config, roundNumber: saved.roundNumber }
  }
  if (saved.seat && (saved.screen === 'reveal' || saved.screen === 'play')) {
    return {
      name: saved.screen,
      config: saved.config,
      roundNumber: saved.roundNumber,
      seat: saved.seat,
    }
  }
  if (saved.seat && saved.screen === 'seatConfirm') {
    return {
      name: 'seatConfirm',
      config: saved.config,
      roundNumber: saved.roundNumber,
      seat: saved.seat,
    }
  }
  return { name: 'seats', config: saved.config, roundNumber: saved.roundNumber }
}

function screenFromLocation(): Screen {
  const search = window.location.search
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  if (isInviteAttempt(search)) {
    const parsed = parseGameSearch(search)
    if (!parsed) return { name: 'invalid', reason: inviteProblem(search) }
    const saved = loadSavedGame()
    const seat = loadSeat(parsed.config.gameCode, parsed.config.playerCount)
    if (
      saved &&
      saved.mode === 'sync' &&
      saved.config.gameCode === parsed.config.gameCode
    ) {
      return screenFromSaved({
        ...saved,
        config: parsed.config,
        roundNumber: parsed.roundNumber,
        seat: seat ?? saved.seat,
      })
    }
    if (seat) {
      return {
        name: 'play',
        config: parsed.config,
        roundNumber: parsed.roundNumber,
        seat,
      }
    }
    return {
      name: 'seats',
      config: parsed.config,
      roundNumber: parsed.roundNumber,
    }
  }
  if (params.get('setup') === 'sync' || params.get('setup') === 'pass') {
    return { name: 'setup', mode: params.get('setup') as Mode }
  }
  if (params.get('join') === '1') return { name: 'join' }
  const saved = loadSavedGame()
  if (saved?.mode === 'pass') return screenFromSaved(saved)
  return { name: 'home' }
}

export default function App() {
  const [draft, setDraft] = useState<SetupDraft>(() => loadDraft())
  const [screen, setScreen] = useState<Screen>(() => screenFromLocation())
  const [howTo, setHowTo] = useState(false)
  const [joinValue, setJoinValue] = useState('')
  const [joinError, setJoinError] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [shareNote, setShareNote] = useState('')
  const [showLink, setShowLink] = useState(false)
  const [confirmReveal, setConfirmReveal] = useState(false)
  const [answerOpen, setAnswerOpen] = useState(() => loadSavedGame()?.answerOpen ?? false)
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null)
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null)
  const [timerPaused, setTimerPaused] = useState(0)
  const [playerName, setPlayerName] = useState(() => {
    const initial = screenFromLocation()
    return 'config' in initial ? loadPlayerName(initial.config.gameCode) : ''
  })
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const screenRef = useRef(screen)
  const leaveAfterConfirm = useRef<Screen | null>(null)

  const round = useMemo(() => {
    if (
      screen.name === 'reveal' ||
      screen.name === 'play' ||
      screen.name === 'pass' ||
      screen.name === 'lobby' ||
      screen.name === 'seats' ||
      screen.name === 'seatConfirm'
    ) {
      return dealRound(screen.config, screen.roundNumber)
    }
    return null
  }, [screen])

  const navigate = (next: Screen, historyMode: 'push' | 'replace' = 'push') => {
    const state: HistoryState = { screen: next }
    const url = urlFor(next)
    if (historyMode === 'replace') window.history.replaceState(state, '', url)
    else window.history.pushState(state, '', url)
    setScreen(next)
  }

  const persistScreen = (next: Screen, name = playerName, revealed = answerOpen) => {
    const saved = savedFromScreen(next, name, revealed)
    if (saved) saveGame(saved)
  }

  useEffect(() => {
    saveDraft(draft)
  }, [draft])

  useEffect(() => {
    screenRef.current = screen
    persistScreen(screen)
    document.title = titleFor(screen)
    headingRef.current?.focus()
  }, [screen, playerName, answerOpen])

  useEffect(() => {
    const initial = screenFromLocation()
    window.history.replaceState({ screen: initial } satisfies HistoryState, '', urlFor(initial))
  }, [])

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next = (event.state as HistoryState | null)?.screen ?? screenFromLocation()
      const current = screenRef.current
      if (isActiveGame(current) && (next.name === 'home' || next.name === 'join' || next.name === 'invalid')) {
        window.history.pushState({ screen: current } satisfies HistoryState, '', urlFor(current))
        leaveAfterConfirm.current = { name: 'home' }
        setConfirmLeave(true)
        return
      }
      setScreen(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (!isActiveGame(screen)) return
    let lock: { release: () => Promise<void> } | null = null
    const acquire = async () => {
      try {
        const wakeLock = (
          navigator as Navigator & {
            wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }
          }
        ).wakeLock
        lock = (await wakeLock?.request('screen')) ?? null
      } catch {
        lock = null
      }
    }
    void acquire()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release()
    }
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

  const resetRoundUi = () => {
    setConfirmReveal(false)
    setAnswerOpen(false)
    setTimerSeconds(null)
    setTimerEndsAt(null)
    setTimerPaused(0)
    setAdvancing(false)
  }

  const finishLeave = () => {
    const current = screenRef.current
    if ('config' in current) {
      clearSeat(current.config.gameCode)
      clearPlayerName(current.config.gameCode)
    }
    clearSavedGame()
    setPlayerName('')
    resetRoundUi()
    setConfirmLeave(false)
    const next = leaveAfterConfirm.current ?? { name: 'home' }
    leaveAfterConfirm.current = null
    navigate(next, 'replace')
  }

  const requestLeave = (next: Screen = { name: 'home' }) => {
    if (!isActiveGame(screen)) {
      navigate(next)
      return
    }
    leaveAfterConfirm.current = next
    setConfirmLeave(true)
  }

  const goHome = () => {
    if (isActiveGame(screen)) {
      requestLeave({ name: 'home' })
      return
    }
    navigate({ name: 'home' })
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
      customCategoryName: draft.customCategoryName,
      hintEnabled: draft.hintEnabled,
    })
    resetRoundUi()
    setPlayerName('')
    if (mode === 'sync') {
      navigate({ name: 'lobby', config, roundNumber: 1 })
      return
    }
    navigate({
      name: 'pass',
      config,
      roundNumber: 1,
      seat: 1,
      phase: 'handoff',
    })
  }

  const nextRound = (config: GameConfig, roundNumber: number, mode: Mode, seat?: number) => {
    if (advancing) return
    setAdvancing(true)
    const next = roundNumber + 1
    resetRoundUi()
    if (mode === 'sync') {
      navigate({ name: 'reveal', config, roundNumber: next, seat: seat ?? 1 })
      return
    }
    navigate({
      name: 'pass',
      config,
      roundNumber: next,
      seat: 1,
      phase: 'handoff',
    })
  }

  const resumeGame = () => {
    const saved = loadSavedGame()
    if (!saved) return
    setPlayerName(saved.playerName || loadPlayerName(saved.config.gameCode))
    setAnswerOpen(saved.answerOpen)
    navigate(screenFromSaved(saved))
  }

  const shareCurrent = async (config: GameConfig, roundNumber: number) => {
    const url = buildShareUrl(config, roundNumber)
    const result = await shareInvite(url)
    if (result === 'copied') {
      setCopied(true)
      setShareNote('Link copied. Send it to the table.')
      window.setTimeout(() => {
        setCopied(false)
        setShareNote('')
      }, 1800)
      return
    }
    if (result === 'failed') {
      setCopyFailed(true)
      setShowLink(true)
      setShareNote('Couldn’t share automatically. The link is below.')
    }
  }

  const currentShare =
    screen.name === 'lobby' ||
    screen.name === 'seats' ||
    screen.name === 'seatConfirm' ||
    screen.name === 'reveal' ||
    screen.name === 'play'
      ? { config: screen.config, roundNumber: screen.roundNumber }
      : null

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={goHome} aria-label="Imposter home">
          <div className="brand-mark">?</div>
          <div>
            <h1>Imposter</h1>
            <p>Family party game</p>
          </div>
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setHowTo(true)}>
          How to Play
        </button>
      </header>

      {screen.name === 'home' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            Who’s bluffing at game night?
          </h2>
          <p className="lede">
            One secret word. A sneaky Imposter. Big clues, bigger accusations. Ready in about as
            long as it takes to find the good snacks.
          </p>
          {loadSavedGame() ? (
            <button type="button" className="btn btn-primary btn-block" onClick={resumeGame}>
              Resume game
            </button>
          ) : null}
          <button
            type="button"
            className={`btn btn-block choice ${loadSavedGame() ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => navigate({ name: 'setup', mode: 'sync' })}
          >
            Create a game
            <small>Everyone plays on their own phone. You host and share a link.</small>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-block choice"
            onClick={() => navigate({ name: 'setup', mode: 'pass' })}
          >
            Pass one phone
            <small>One device goes around the table. No extra phones needed.</small>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block choice"
            onClick={() => {
              setJoinError('')
              navigate({ name: 'join' })
            }}
          >
            Join a game
            <small>Paste the host’s invite link if the QR code is being shy.</small>
          </button>
        </main>
      ) : null}

      {screen.name === 'join' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            Join a game
          </h2>
          <p className="lede">
            Paste the host’s invite link. A short game label alone is not enough — the link carries
            the whole setup.
          </p>
          <label className="label" htmlFor="join-link">
            <span>Invite link</span>
          </label>
          <textarea
            id="join-link"
            className="textarea"
            value={joinValue}
            onChange={(event) => setJoinValue(event.target.value)}
            placeholder="https://… invite link from the host"
          />
          {joinError ? (
            <p className="error" role="alert">
              {joinError}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              const parsed = parseShareInput(joinValue)
              if (!parsed) {
                setJoinError('That link looks incomplete. Ask the host to resend it.')
                return
              }
              const seat = loadSeat(parsed.config.gameCode, parsed.config.playerCount)
              setPlayerName(loadPlayerName(parsed.config.gameCode))
              navigate(
                seat
                  ? {
                      name: 'play',
                      config: parsed.config,
                      roundNumber: parsed.roundNumber,
                      seat,
                    }
                  : {
                      name: 'seats',
                      config: parsed.config,
                      roundNumber: parsed.roundNumber,
                    },
              )
            }}
          >
            Join game
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => navigate({ name: 'home' })}
          >
            Back
          </button>
        </main>
      ) : null}

      {screen.name === 'invalid' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            That invite didn’t work
          </h2>
          <p className="lede">{screen.reason}</p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => navigate({ name: 'setup', mode: 'sync' })}
          >
            Create a game
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => navigate({ name: 'join' })}
          >
            Join a game
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => navigate({ name: 'home' })}
          >
            Back home
          </button>
        </main>
      ) : null}

      {screen.name === 'setup' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            {screen.mode === 'sync' ? 'Create a game' : 'Pass one phone'}
          </h2>
          <p className="lede">
            {screen.mode === 'sync'
              ? 'Set the table, then share a link so everyone can join on their own phone.'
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
                    onClick={() => updateDraft({ categoryId: option.id as CategoryId })}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            {draft.categoryId === 'custom' ? (
              <>
                <div>
                  <label className="label" htmlFor="custom-category">
                    <span>Category name</span>
                    <span className="meta">optional</span>
                  </label>
                  <input
                    id="custom-category"
                    className="text-input"
                    maxLength={MAX_CUSTOM_CATEGORY_LENGTH}
                    value={draft.customCategoryName}
                    onChange={(event) => updateDraft({ customCategoryName: event.target.value })}
                    placeholder="Family jokes"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="custom-words">
                    <span>Custom words</span>
                    <span className="meta">3+ please</span>
                  </label>
                  <textarea
                    id="custom-words"
                    className="textarea"
                    value={draft.customWordsText}
                    onChange={(event) => updateDraft({ customWordsText: event.target.value })}
                    placeholder="Lake house, Uncle Bob, Bingo night"
                  />
                  <p className="hint">
                    Up to {MAX_CUSTOM_WORD_LENGTH} characters each. Commas or new lines both work.
                  </p>
                </div>
              </>
            ) : null}
            <div className="toggle">
              <div>
                <strong id="hint-label">Show category hint to Imposter</strong>
                <p className="hint">Default on, so bluffing stays fun and fair.</p>
              </div>
              <button
                type="button"
                className="switch"
                role="switch"
                aria-checked={draft.hintEnabled}
                aria-labelledby="hint-label"
                onClick={() => updateDraft({ hintEnabled: !draft.hintEnabled })}
              />
            </div>
          </section>
          {draft.categoryId === 'custom' && parseCustomWords(draft.customWordsText).length < 3 ? (
            <p className="error" role="alert">
              Add at least 3 custom words, separated by commas or new lines.
            </p>
          ) : null}
          <div className="sticky-actions stack">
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
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => navigate({ name: 'home' })}
            >
              Back
            </button>
          </div>
        </main>
      ) : null}

      {screen.name === 'lobby' && round ? (
        <Lobby
          headingRef={headingRef}
          config={screen.config}
          roundNumber={screen.roundNumber}
          copied={copied}
          copyFailed={copyFailed}
          shareNote={shareNote}
          showLink={showLink}
          onToggleLink={() => setShowLink((value) => !value)}
          onShare={() => void shareCurrent(screen.config, screen.roundNumber)}
          onCopy={async () => {
            const ok = await copyText(buildShareUrl(screen.config, screen.roundNumber))
            if (ok) {
              setCopyFailed(false)
              setCopied(true)
              setShareNote('Link copied. Send it to the table.')
              window.setTimeout(() => {
                setCopied(false)
                setShareNote('')
              }, 1800)
              return
            }
            setCopyFailed(true)
            setShowLink(true)
          }}
          onPickSeat={() =>
            navigate({
              name: 'seats',
              config: screen.config,
              roundNumber: screen.roundNumber,
            })
          }
          onBack={() => navigate({ name: 'setup', mode: 'sync' })}
        />
      ) : null}

      {screen.name === 'seats' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            Pick your seat
          </h2>
          <p className="lede">
            Round {screen.roundNumber} · {screen.config.playerCount} players. Each person picks a
            different number. Sit where you actually sat. Or lie. We’re not cops.
          </p>
          <label className="label" htmlFor="player-name">
            <span>Your name</span>
            <span className="meta">optional</span>
          </label>
          <input
            id="player-name"
            className="text-input"
            maxLength={24}
            value={playerName}
            onChange={(event) => {
              const next = event.target.value
              setPlayerName(next)
              savePlayerName(screen.config.gameCode, next)
            }}
            placeholder="Aunt May"
          />
          <div className="seat-grid">
            {Array.from({ length: screen.config.playerCount }, (_, index) => index + 1).map(
              (seat) => (
                <button
                  key={seat}
                  type="button"
                  className="seat"
                  onClick={() => {
                    saveSeat(screen.config.gameCode, seat)
                    navigate({
                      name: 'seatConfirm',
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
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => requestLeave({ name: 'home' })}
          >
            Leave game
          </button>
        </main>
      ) : null}

      {screen.name === 'seatConfirm' ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            You’re Player {screen.seat}
          </h2>
          <p className="lede">
            {playerName ? `${playerName}, remember` : 'Remember'} this number. If two people pick
            the same seat, the clues get weird fast.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() =>
              navigate({
                name: 'reveal',
                config: screen.config,
                roundNumber: screen.roundNumber,
                seat: screen.seat,
              })
            }
          >
            See my card
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              clearSeat(screen.config.gameCode)
              navigate({
                name: 'seats',
                config: screen.config,
                roundNumber: screen.roundNumber,
              })
            }}
          >
            Change seat
          </button>
        </main>
      ) : null}

      {screen.name === 'reveal' && round ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            Secret card
          </h2>
          <p className="meta">
            Round {screen.roundNumber}
            {playerName ? ` · ${playerName}` : ''} · Player {screen.seat}
          </p>
          <RevealCard
            view={viewForSeat(screen.config, round, screen.seat)}
            gameCode={screen.config.gameCode}
            onHiddenContinue={() =>
              navigate({
                name: 'play',
                config: screen.config,
                roundNumber: screen.roundNumber,
                seat: screen.seat,
              })
            }
          />
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              clearSeat(screen.config.gameCode)
              navigate({
                name: 'seats',
                config: screen.config,
                roundNumber: screen.roundNumber,
              })
            }}
          >
            Change seat
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => requestLeave({ name: 'home' })}
          >
            Leave game
          </button>
        </main>
      ) : null}

      {screen.name === 'play' && round ? (
        <main className="stack">
          <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
            Round {screen.roundNumber}
          </h2>
          <p className="meta">
            {playerName ? `${playerName} · ` : ''}You are Player {screen.seat}
          </p>
          <div className="banner">
            <span>Starts first</span>
            <strong>Player {round.starterSeat}</strong>
            <p>{startFlavor(screen.config.gameCode, screen.roundNumber)}</p>
          </div>
          <p className="lede">
            Give one-word clues, then vote. The Imposter gets one last guess. When the arguing gets
            fancy, reveal the answer together.
          </p>
          <div className="chips">
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === 120}
              onClick={() => {
                setTimerSeconds(120)
                setTimerEndsAt(null)
                setTimerPaused(120)
              }}
            >
              2 min
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === 180}
              onClick={() => {
                setTimerSeconds(180)
                setTimerEndsAt(null)
                setTimerPaused(180)
              }}
            >
              3 min
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={timerSeconds === null}
              onClick={() => {
                setTimerSeconds(null)
                setTimerEndsAt(null)
                setTimerPaused(0)
              }}
            >
              No timer
            </button>
          </div>
          {timerSeconds ? (
            <Timer
              seconds={timerSeconds}
              endsAt={timerEndsAt}
              pausedRemaining={timerPaused}
              onEndsAt={setTimerEndsAt}
              onPausedRemaining={setTimerPaused}
            />
          ) : null}
          {answerOpen ? (
            <section className="panel stack">
              <p className="privacy-kicker">The truth, finally</p>
              <p className="secret-word">{round.word}</p>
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
              className="btn btn-primary btn-block"
              onClick={() => setConfirmReveal(true)}
            >
              Reveal Answer
            </button>
          )}
          <button
            type="button"
            className={`btn btn-block ${answerOpen ? 'btn-primary' : 'btn-secondary'}`}
            disabled={advancing}
            onClick={() => nextRound(screen.config, screen.roundNumber, 'sync', screen.seat)}
          >
            Next Round
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() =>
              navigate({
                name: 'reveal',
                config: screen.config,
                roundNumber: screen.roundNumber,
                seat: screen.seat,
              })
            }
          >
            Peek at my card again
          </button>
          {currentShare ? (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => void shareCurrent(currentShare.config, currentShare.roundNumber)}
            >
              Invite players
            </button>
          ) : null}
          {shareNote ? (
            <p className={copyFailed ? 'error' : 'copied'} aria-live="polite">
              {shareNote}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              clearSeat(screen.config.gameCode)
              navigate({
                name: 'seats',
                config: screen.config,
                roundNumber: screen.roundNumber,
              })
            }}
          >
            Change seat
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => requestLeave({ name: 'home' })}
          >
            Leave game
          </button>
          <p className="hint">
            Everyone tap Next Round together after the reveal so the table stays on the same word.
          </p>
        </main>
      ) : null}

      {screen.name === 'pass' && round ? (
        <PassPlay
          headingRef={headingRef}
          screen={screen}
          roundWord={round.word}
          categoryLabel={round.categoryLabel}
          imposterSeats={round.imposterSeats}
          starterSeat={round.starterSeat}
          answerOpen={answerOpen}
          confirmReveal={confirmReveal}
          timerSeconds={timerSeconds}
          timerEndsAt={timerEndsAt}
          timerPaused={timerPaused}
          advancing={advancing}
          onTimer={(value) => {
            setTimerSeconds(value)
            setTimerEndsAt(null)
            setTimerPaused(value ?? 0)
          }}
          onTimerEndsAt={setTimerEndsAt}
          onTimerPaused={setTimerPaused}
          onConfirm={() => setConfirmReveal(true)}
          onCancelConfirm={() => setConfirmReveal(false)}
          onRevealAnswer={() => {
            setAnswerOpen(true)
            setConfirmReveal(false)
          }}
          onHandoffReady={() => navigate({ ...screen, phase: 'reveal' })}
          onCardHidden={() => {
            if (screen.seat >= screen.config.playerCount) {
              navigate({ ...screen, phase: 'discuss' })
              return
            }
            navigate({ ...screen, seat: screen.seat + 1, phase: 'handoff' })
          }}
          onNextRound={() => nextRound(screen.config, screen.roundNumber, 'pass')}
          onHome={() => requestLeave({ name: 'home' })}
        />
      ) : null}

      {howTo ? <HowToPlay onClose={() => setHowTo(false)} /> : null}
      {confirmLeave ? (
        <ConfirmDialog
          title="Leave this game?"
          body="You’ll lose this seat on this phone. The rest of the table can keep playing if they still have the invite link."
          confirmLabel="Leave game"
          onConfirm={finishLeave}
          onCancel={() => {
            leaveAfterConfirm.current = null
            setConfirmLeave(false)
          }}
        />
      ) : null}
    </div>
  )
}

function Lobby({
  headingRef,
  config,
  roundNumber,
  copied,
  copyFailed,
  shareNote,
  showLink,
  onCopy,
  onShare,
  onToggleLink,
  onPickSeat,
  onBack,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>
  config: GameConfig
  roundNumber: number
  copied: boolean
  copyFailed: boolean
  shareNote: string
  showLink: boolean
  onCopy: () => void
  onShare: () => void
  onToggleLink: () => void
  onPickSeat: () => void
  onBack: () => void
}) {
  const url = buildShareUrl(config, roundNumber)
  return (
    <main className="stack">
      <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
        Invite everyone
      </h2>
      <p className="lede">
        Scan the QR code or share the link. Each person opens it on their own phone, then picks a
        seat.
      </p>
      <div className="game-id">
        <span className="badge">Round {roundNumber}</span>
        <p className="hint">Game label {config.gameCode} — for matching screens, not for joining.</p>
      </div>
      <QrShare url={url} />
      <div aria-live="polite">
        {copied || shareNote ? <p className="copied">{shareNote || 'Link copied. Send it to the table.'}</p> : null}
        {copyFailed ? <p className="error">Couldn’t copy. The link is below.</p> : null}
      </div>
      <button type="button" className="btn btn-secondary btn-block" onClick={onShare}>
        Share invite
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onCopy}>
        Copy link
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onToggleLink}>
        {showLink ? 'Hide full link' : 'Show full link'}
      </button>
      {showLink ? <p className="hint share-link">{url}</p> : null}
      <p className="meta">
        {config.playerCount} players · {config.imposterCount}{' '}
        {config.imposterCount === 1 ? 'imposter' : 'imposters'} ·{' '}
        {config.categoryId === 'custom'
          ? config.customCategoryName || `${config.customWords.length} custom words`
          : CATEGORY_OPTIONS.find((option) => option.id === config.categoryId)?.label}
      </p>
      <div className="sticky-actions stack">
        <button type="button" className="btn btn-primary btn-block" onClick={onPickSeat}>
          Pick my seat
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  )
}

function PassPlay({
  headingRef,
  screen,
  roundWord,
  categoryLabel,
  imposterSeats,
  starterSeat,
  answerOpen,
  confirmReveal,
  timerSeconds,
  timerEndsAt,
  timerPaused,
  advancing,
  onTimer,
  onTimerEndsAt,
  onTimerPaused,
  onConfirm,
  onCancelConfirm,
  onRevealAnswer,
  onHandoffReady,
  onCardHidden,
  onNextRound,
  onHome,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>
  screen: Extract<Screen, { name: 'pass' }>
  roundWord: string
  categoryLabel: string
  imposterSeats: number[]
  starterSeat: number
  answerOpen: boolean
  confirmReveal: boolean
  timerSeconds: number | null
  timerEndsAt: number | null
  timerPaused: number
  advancing: boolean
  onTimer: (value: number | null) => void
  onTimerEndsAt: (value: number | null) => void
  onTimerPaused: (value: number) => void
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
        <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
          Pass phone to Player {screen.seat}
        </h2>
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
        <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
          Player {screen.seat}, peek
        </h2>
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
      <h2 className="screen-title" tabIndex={-1} ref={headingRef}>
        Round {screen.roundNumber}
      </h2>
      <p className="lede">Discuss & Vote</p>
      <div className="banner">
        <span>Starts first</span>
        <strong>Player {starterSeat}</strong>
        <p>{startFlavor(screen.config.gameCode, screen.roundNumber)}</p>
      </div>
      <div className="chips">
        <button
          type="button"
          className="chip"
          aria-pressed={timerSeconds === 120}
          onClick={() => onTimer(120)}
        >
          2 min
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={timerSeconds === 180}
          onClick={() => onTimer(180)}
        >
          3 min
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={timerSeconds === null}
          onClick={() => onTimer(null)}
        >
          No timer
        </button>
      </div>
      {timerSeconds ? (
        <Timer
          seconds={timerSeconds}
          endsAt={timerEndsAt}
          pausedRemaining={timerPaused}
          onEndsAt={onTimerEndsAt}
          onPausedRemaining={onTimerPaused}
        />
      ) : null}
      {answerOpen ? (
        <section className="panel stack">
          <p className="secret-word">{roundWord}</p>
          <p>Category: {categoryLabel}</p>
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
        <button type="button" className="btn btn-primary btn-block" onClick={onConfirm}>
          Reveal Imposter
        </button>
      )}
      <button
        type="button"
        className={`btn btn-block ${answerOpen ? 'btn-primary' : 'btn-secondary'}`}
        disabled={advancing}
        onClick={onNextRound}
      >
        Next Round
      </button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onHome}>
        End game
      </button>
    </main>
  )
}
