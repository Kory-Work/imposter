import { rngFromSeed, shuffle } from './prng.ts'
import {
  type CategoryId,
  type DealtWord,
  getWordPool,
  isCategoryId,
} from './words.ts'

export const MIN_PLAYERS = 3
export const DEFAULT_PLAYERS = 8
export const DEFAULT_IMPOSTERS = 1
export const GAME_CODE_LENGTH = 4
export const GAME_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

export type GameConfig = {
  gameCode: string
  playerCount: number
  imposterCount: number
  categoryId: CategoryId
  customWords: string[]
  hintEnabled: boolean
}

export type RoundDeal = {
  roundNumber: number
  word: string
  categoryLabel: string
  imposterSeats: number[]
  starterSeat: number
}

export type SeatView = {
  seat: number
  isImposter: boolean
  word: string | null
  categoryLabel: string
  hintEnabled: boolean
  starterSeat: number
  roundNumber: number
}

export function clampPlayerCount(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PLAYERS
  return Math.max(MIN_PLAYERS, Math.floor(value))
}

export function maxImposterCount(playerCount: number): number {
  return Math.max(1, clampPlayerCount(playerCount) - 2)
}

export function clampImposterCount(
  imposterCount: number,
  playerCount: number,
): number {
  const max = maxImposterCount(playerCount)
  if (!Number.isFinite(imposterCount)) return DEFAULT_IMPOSTERS
  return Math.min(max, Math.max(1, Math.floor(imposterCount)))
}

export function normalizeGameCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, GAME_CODE_LENGTH)
}

export function isValidGameCode(code: string): boolean {
  return new RegExp(`^[A-Z]{${GAME_CODE_LENGTH}}$`).test(code)
}

export function generateGameCode(
  random: () => number = Math.random,
): string {
  let code = ''
  for (let i = 0; i < GAME_CODE_LENGTH; i += 1) {
    const index = Math.floor(random() * GAME_CODE_ALPHABET.length)
    code += GAME_CODE_ALPHABET[index]
  }
  return code
}

export function createDefaultConfig(
  overrides: Partial<GameConfig> = {},
): GameConfig {
  const playerCount = clampPlayerCount(overrides.playerCount ?? DEFAULT_PLAYERS)
  return {
    gameCode: overrides.gameCode ?? generateGameCode(),
    playerCount,
    imposterCount: clampImposterCount(
      overrides.imposterCount ?? DEFAULT_IMPOSTERS,
      playerCount,
    ),
    categoryId: overrides.categoryId ?? 'mix',
    customWords: overrides.customWords ?? [],
    hintEnabled: overrides.hintEnabled ?? true,
  }
}

function deckSeed(config: GameConfig): string {
  const customKey =
    config.categoryId === 'custom'
      ? config.customWords.map((word) => word.toLowerCase()).join('|')
      : ''
  return `${config.gameCode}|deck|${config.categoryId}|${customKey}`
}

export function buildWordDeck(config: GameConfig): DealtWord[] {
  const pool = getWordPool(config.categoryId, config.customWords)
  if (pool.length === 0) {
    throw new Error('Word pool is empty')
  }
  return shuffle(pool, rngFromSeed(deckSeed(config)))
}

export function wordForRound(config: GameConfig, roundNumber: number): DealtWord {
  const deck = buildWordDeck(config)
  const index = (Math.max(1, roundNumber) - 1) % deck.length
  return deck[index]!
}

export function pickImposterSeats(
  config: GameConfig,
  roundNumber: number,
): number[] {
  const seats = Array.from({ length: config.playerCount }, (_, i) => i + 1)
  const shuffled = shuffle(
    seats,
    rngFromSeed(
      `${config.gameCode}|r${roundNumber}|imposters|p${config.playerCount}|i${config.imposterCount}`,
    ),
  )
  return shuffled.slice(0, config.imposterCount).sort((a, b) => a - b)
}

export function pickStarterSeat(
  config: GameConfig,
  roundNumber: number,
): number {
  const rng = rngFromSeed(
    `${config.gameCode}|r${roundNumber}|starter|p${config.playerCount}`,
  )
  return Math.floor(rng() * config.playerCount) + 1
}

export function dealRound(config: GameConfig, roundNumber: number): RoundDeal {
  const safeRound = Math.max(1, Math.floor(roundNumber) || 1)
  const dealt = wordForRound(config, safeRound)
  return {
    roundNumber: safeRound,
    word: dealt.word,
    categoryLabel: dealt.categoryLabel,
    imposterSeats: pickImposterSeats(config, safeRound),
    starterSeat: pickStarterSeat(config, safeRound),
  }
}

export function viewForSeat(
  config: GameConfig,
  round: RoundDeal,
  seat: number,
): SeatView {
  const isImposter = round.imposterSeats.includes(seat)
  return {
    seat,
    isImposter,
    word: isImposter ? null : round.word,
    categoryLabel: round.categoryLabel,
    hintEnabled: config.hintEnabled,
    starterSeat: round.starterSeat,
    roundNumber: round.roundNumber,
  }
}

export function formatSeatList(seats: readonly number[]): string {
  if (seats.length === 0) return ''
  if (seats.length === 1) return `Player ${seats[0]}`
  if (seats.length === 2) return `Player ${seats[0]} and Player ${seats[1]}`
  const head = seats.slice(0, -1).map((seat) => `Player ${seat}`).join(', ')
  return `${head}, and Player ${seats[seats.length - 1]}`
}

export function sanitizeConfig(config: GameConfig): GameConfig {
  const playerCount = clampPlayerCount(config.playerCount)
  const categoryId = isCategoryId(config.categoryId) ? config.categoryId : 'mix'
  return {
    gameCode: isValidGameCode(config.gameCode)
      ? config.gameCode
      : normalizeGameCode(config.gameCode).padEnd(GAME_CODE_LENGTH, 'X'),
    playerCount,
    imposterCount: clampImposterCount(config.imposterCount, playerCount),
    categoryId,
    customWords: config.customWords,
    hintEnabled: Boolean(config.hintEnabled),
  }
}
