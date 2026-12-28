import { describe, expect, it } from 'vitest'
import {
  type GameConfig,
  MAX_PLAYERS,
  clampPlayerCount,
  createDefaultConfig,
  dealRound,
  generateGameCode,
  maxImposterCount,
  pickImposterSeats,
  viewForSeat,
  wordForRound,
} from './game.ts'
import { rngFromSeed, shuffle } from './prng.ts'
import {
  buildShareSearchParams,
  inviteProblem,
  isInviteAttempt,
  parseGameSearch,
  parseShareInput,
} from './url.ts'
import {
  MAX_CUSTOM_WORD_LENGTH,
  countBuiltInWords,
  getWordPool,
  parseCustomWords,
} from './words.ts'

function config(overrides: Partial<GameConfig> = {}): GameConfig {
  return createDefaultConfig({
    gameCode: 'KITE',
    playerCount: 8,
    imposterCount: 1,
    categoryId: 'mix',
    customWords: [],
    customCategoryName: '',
    hintEnabled: true,
    ...overrides,
  })
}

describe('word packs', () => {
  it('includes at least 200 family-friendly built-in words', () => {
    expect(countBuiltInWords()).toBeGreaterThanOrEqual(200)
  })

  it('parses custom words from commas or newlines', () => {
    expect(parseCustomWords('Grandma pie, Uncle Bob\nLake house, grandma pie')).toEqual([
      'Grandma pie',
      'Uncle Bob',
      'Lake house',
    ])
  })

  it('clamps extra-long custom words', () => {
    const long = 'A'.repeat(MAX_CUSTOM_WORD_LENGTH + 12)
    expect(parseCustomWords(long)[0]).toHaveLength(MAX_CUSTOM_WORD_LENGTH)
  })

  it('includes cheeky family-safe staples in Mix All', () => {
    const words = getWordPool('mix', []).map((entry) => entry.word)
    for (const staple of [
      'HOA Meeting',
      'Reply All',
      'Tax Audit',
      'IKEA Assembly',
      'Midlife Crisis',
      '3 AM Infomercial',
      'Group Chat',
      'Gas Station Sushi',
      'Emotional Support Water Bottle',
      'Unpaid Intern',
    ]) {
      expect(words).toContain(staple)
    }
  })
})

describe('deterministic PRNG', () => {
  it('replays the same sequence for the same seed', () => {
    const a = rngFromSeed('KITE|deck')
    const b = rngFromSeed('KITE|deck')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it('shuffles identically for the same seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(shuffle(items, rngFromSeed('same'))).toEqual(
      shuffle(items, rngFromSeed('same')),
    )
  })
})

describe('dealRound', () => {
  it('gives every seat the same word and imposters for a given seed', () => {
    const game = config({ playerCount: 8, imposterCount: 2 })
    const first = dealRound(game, 1)
    const second = dealRound(game, 1)

    expect(second).toEqual(first)

    for (let seat = 1; seat <= game.playerCount; seat += 1) {
      const viewA = viewForSeat(game, first, seat)
      const viewB = viewForSeat(game, dealRound(game, 1), seat)
      expect(viewB).toEqual(viewA)
      if (first.imposterSeats.includes(seat)) {
        expect(viewA.isImposter).toBe(true)
        expect(viewA.word).toBeNull()
      } else {
        expect(viewA.word).toBe(first.word)
      }
    }
  })

  it('does not immediately repeat the secret word across consecutive rounds', () => {
    const game = config()
    const words = Array.from({ length: 12 }, (_, index) => wordForRound(game, index + 1).word)
    for (let i = 1; i < words.length; i += 1) {
      expect(words[i]).not.toBe(words[i - 1])
    }
    expect(new Set(words).size).toBe(words.length)
  })

  it.each([3, 8, 12, 20])(
    'handles %i players with valid imposters and a starter',
    (playerCount) => {
      const game = config({
        playerCount,
        imposterCount: Math.min(2, maxImposterCount(playerCount)),
      })
      const round = dealRound(game, 3)
      expect(round.imposterSeats).toHaveLength(game.imposterCount)
      expect(new Set(round.imposterSeats).size).toBe(game.imposterCount)
      for (const seat of round.imposterSeats) {
        expect(seat).toBeGreaterThanOrEqual(1)
        expect(seat).toBeLessThanOrEqual(playerCount)
      }
      expect(round.starterSeat).toBeGreaterThanOrEqual(1)
      expect(round.starterSeat).toBeLessThanOrEqual(playerCount)
      expect(round.word.length).toBeGreaterThan(0)
    },
  )

  it('changes imposters when the round advances', () => {
    const game = config({ playerCount: 12, imposterCount: 2 })
    const seen = new Set<string>()
    for (let round = 1; round <= 8; round += 1) {
      seen.add(pickImposterSeats(game, round).join(','))
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it('uses custom words when that category is selected', () => {
    const game = config({
      categoryId: 'custom',
      customWords: ['Lake House', 'Bingo Night', 'Dad Jokes'],
    })
    const words = new Set(
      [1, 2, 3].map((round) => dealRound(game, round).word),
    )
    expect(words).toEqual(new Set(['Lake House', 'Bingo Night', 'Dad Jokes']))
  })
})

describe('player count', () => {
  it('caps player count at 50 and keeps the minimum of 3', () => {
    expect(clampPlayerCount(1e9)).toBe(MAX_PLAYERS)
    expect(clampPlayerCount(51)).toBe(50)
    expect(clampPlayerCount(50)).toBe(50)
    expect(clampPlayerCount(1)).toBe(3)
    expect(parseGameSearch('?mode=sync&code=KITE&players=5000')?.config.playerCount).toBe(50)
  })
})

describe('share URLs', () => {
  it('round-trips game settings, including custom words and hint toggle', () => {
    const game = config({
      gameCode: 'MOON',
      playerCount: 12,
      imposterCount: 3,
      categoryId: 'custom',
      customWords: ['Lake House', 'Uncle Bob'],
      customCategoryName: 'Family jokes',
      hintEnabled: false,
    })
    const parsed = parseGameSearch(`?${buildShareSearchParams(game, 4).toString()}`)
    expect(parsed).toEqual({ config: game, roundNumber: 4 })
  })

  it('parses a pasted share link', () => {
    const game = config({ gameCode: 'BEAR', playerCount: 3 })
    const url = `https://imposter.pages.dev/?${buildShareSearchParams(game, 2).toString()}`
    expect(parseShareInput(url)).toEqual({ config: game, roundNumber: 2 })
  })

  it('flags incomplete invite links instead of treating them as home', () => {
    expect(isInviteAttempt('?mode=sync')).toBe(true)
    expect(parseGameSearch('?mode=sync')).toBeNull()
    expect(inviteProblem('?mode=sync')).toMatch(/missing the game details/i)
    expect(parseGameSearch('?mode=sync&code=AB')).toBeNull()
    expect(isInviteAttempt('')).toBe(false)
  })
})

describe('game codes', () => {
  it('generates a 4-letter code', () => {
    expect(generateGameCode(() => 0)).toMatch(/^[A-Z]{4}$/)
  })
})
