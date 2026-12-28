import {
  type GameConfig,
  clampImposterCount,
  clampPlayerCount,
  createDefaultConfig,
  isValidGameCode,
} from './engine/game.ts'
import { isCategoryId, parseCustomWords } from './engine/words.ts'
import { readJson, readStorage, removeStorage, writeStorage } from './storage.ts'

export const SETUP_KEY = 'imposter-setup'
export const GAME_KEY = 'imposter-game'
export const SEAT_KEY = 'imposter-seat'
export const NAME_KEY = 'imposter-name'

export type Mode = 'sync' | 'pass'

export type SetupDraft = {
  playerCount: number
  imposterCount: number
  categoryId: GameConfig['categoryId']
  customWordsText: string
  customCategoryName: string
  hintEnabled: boolean
}

export type PassPhase = 'handoff' | 'reveal' | 'discuss'

export type SavedGame = {
  mode: Mode
  config: GameConfig
  roundNumber: number
  seat: number | null
  screen: 'lobby' | 'seats' | 'seatConfirm' | 'reveal' | 'play' | 'pass'
  passPhase?: PassPhase
  playerName: string
  answerOpen: boolean
}

export function defaultDraft(): SetupDraft {
  return {
    playerCount: 8,
    imposterCount: 1,
    categoryId: 'mix',
    customWordsText: '',
    customCategoryName: '',
    hintEnabled: true,
  }
}

export function parseDraft(raw: unknown): SetupDraft {
  const fallback = defaultDraft()
  if (!raw || typeof raw !== 'object') return fallback
  const parsed = raw as Partial<SetupDraft>
  const playerCount = clampPlayerCount(parsed.playerCount ?? fallback.playerCount)
  const categoryId =
    typeof parsed.categoryId === 'string' && isCategoryId(parsed.categoryId)
      ? parsed.categoryId
      : fallback.categoryId
  return {
    playerCount,
    imposterCount: clampImposterCount(
      parsed.imposterCount ?? fallback.imposterCount,
      playerCount,
    ),
    categoryId,
    customWordsText: typeof parsed.customWordsText === 'string' ? parsed.customWordsText : '',
    customCategoryName:
      typeof parsed.customCategoryName === 'string' ? parsed.customCategoryName : '',
    hintEnabled: parsed.hintEnabled ?? true,
  }
}

export function loadDraft(): SetupDraft {
  return parseDraft(readJson('local', SETUP_KEY))
}

export function saveDraft(draft: SetupDraft): void {
  writeStorage('local', SETUP_KEY, JSON.stringify(draft))
}

function parseConfig(raw: unknown): GameConfig | null {
  if (!raw || typeof raw !== 'object') return null
  const parsed = raw as Partial<GameConfig>
  if (typeof parsed.gameCode !== 'string' || !isValidGameCode(parsed.gameCode)) {
    return null
  }
  const playerCount = clampPlayerCount(parsed.playerCount ?? 8)
  const categoryId =
    typeof parsed.categoryId === 'string' && isCategoryId(parsed.categoryId)
      ? parsed.categoryId
      : 'mix'
  const customWords = Array.isArray(parsed.customWords)
    ? parseCustomWords(parsed.customWords.join('\n'))
    : []
  if (categoryId === 'custom' && customWords.length < 3) return null
  return createDefaultConfig({
    gameCode: parsed.gameCode,
    playerCount,
    imposterCount: parsed.imposterCount,
    categoryId,
    customWords,
    customCategoryName: parsed.customCategoryName,
    hintEnabled: parsed.hintEnabled,
  })
}

export function parseSavedGame(raw: unknown): SavedGame | null {
  if (!raw || typeof raw !== 'object') return null
  const parsed = raw as Partial<SavedGame>
  const config = parseConfig(parsed.config)
  if (!config) return null
  if (parsed.mode !== 'sync' && parsed.mode !== 'pass') return null
  const roundNumber = Math.max(1, Math.floor(Number(parsed.roundNumber) || 1))
  const seatValue = parsed.seat == null ? null : Math.floor(Number(parsed.seat))
  const seat =
    seatValue && seatValue >= 1 && seatValue <= config.playerCount ? seatValue : null
  const screen = parsed.screen
  const allowed = new Set(['lobby', 'seats', 'seatConfirm', 'reveal', 'play', 'pass'])
  if (!screen || !allowed.has(screen)) return null
  const passPhase =
    parsed.passPhase === 'handoff' ||
    parsed.passPhase === 'reveal' ||
    parsed.passPhase === 'discuss'
      ? parsed.passPhase
      : 'handoff'
  return {
    mode: parsed.mode,
    config,
    roundNumber,
    seat,
    screen,
    passPhase,
    playerName: typeof parsed.playerName === 'string' ? parsed.playerName.slice(0, 24) : '',
    answerOpen: Boolean(parsed.answerOpen),
  }
}

export function loadSavedGame(): SavedGame | null {
  return parseSavedGame(readJson('local', GAME_KEY))
}

export function saveGame(game: SavedGame): void {
  writeStorage('local', GAME_KEY, JSON.stringify(game))
}

export function clearSavedGame(): void {
  removeStorage('local', GAME_KEY)
}

export function seatStorageKey(code: string): string {
  return `${SEAT_KEY}:${code}`
}

export function nameStorageKey(code: string): string {
  return `${NAME_KEY}:${code}`
}

export function loadSeat(code: string, playerCount: number): number | null {
  const saved = Number(readStorage('local', seatStorageKey(code)))
  if (saved >= 1 && saved <= playerCount) return saved
  return null
}

export function saveSeat(code: string, seat: number): void {
  writeStorage('local', seatStorageKey(code), String(seat))
}

export function clearSeat(code: string): void {
  removeStorage('local', seatStorageKey(code))
}

export function loadPlayerName(code: string): string {
  return (readStorage('local', nameStorageKey(code)) ?? '').slice(0, 24)
}

export function savePlayerName(code: string, name: string): void {
  const trimmed = name.trim().slice(0, 24)
  if (!trimmed) {
    removeStorage('local', nameStorageKey(code))
    return
  }
  writeStorage('local', nameStorageKey(code), trimmed)
}

export function clearPlayerName(code: string): void {
  removeStorage('local', nameStorageKey(code))
}
