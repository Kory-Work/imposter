import { describe, expect, it } from 'vitest'
import { createDefaultConfig } from './engine/game.ts'
import { parseDraft, parseSavedGame } from './session.ts'

describe('setup draft', () => {
  it('restores a saved draft and clamps impossible counts', () => {
    expect(
      parseDraft({
        playerCount: 99,
        imposterCount: 40,
        categoryId: 'food',
        customWordsText: 'Pie',
        customCategoryName: 'Kitchen',
        hintEnabled: false,
      }),
    ).toEqual({
      playerCount: 50,
      imposterCount: 40,
      categoryId: 'food',
      customWordsText: 'Pie',
      customCategoryName: 'Kitchen',
      hintEnabled: false,
    })
  })

  it('falls back when storage is junk', () => {
    expect(parseDraft(null).playerCount).toBe(8)
    expect(parseDraft({ categoryId: 'nope' }).categoryId).toBe('mix')
  })
})

describe('saved games', () => {
  it('round-trips a synced game snapshot', () => {
    const config = createDefaultConfig({
      gameCode: 'KITE',
      playerCount: 8,
      customCategoryName: '',
    })
    expect(
      parseSavedGame({
        mode: 'sync',
        config,
        roundNumber: 3,
        seat: 4,
        screen: 'play',
        playerName: 'May',
        answerOpen: true,
      }),
    ).toMatchObject({
      mode: 'sync',
      roundNumber: 3,
      seat: 4,
      screen: 'play',
      playerName: 'May',
      answerOpen: true,
    })
  })

  it('rejects a saved game with a broken code', () => {
    expect(
      parseSavedGame({
        mode: 'sync',
        config: { gameCode: '??' },
        roundNumber: 1,
        seat: 1,
        screen: 'play',
      }),
    ).toBeNull()
  })
})
