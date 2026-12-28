import {
  type GameConfig,
  clampImposterCount,
  clampPlayerCount,
  isValidGameCode,
  normalizeGameCode,
} from './game.ts'
import {
  isCategoryId,
  parseCustomWords,
  serializeCustomWords,
} from './words.ts'

export type ParsedGameUrl = {
  config: GameConfig
  roundNumber: number
}

export function buildShareSearchParams(
  config: GameConfig,
  roundNumber: number,
): URLSearchParams {
  const params = new URLSearchParams()
  params.set('mode', 'sync')
  params.set('code', config.gameCode)
  params.set('players', String(config.playerCount))
  params.set('imposters', String(config.imposterCount))
  params.set('cat', config.categoryId)
  params.set('hint', config.hintEnabled ? '1' : '0')
  params.set('round', String(Math.max(1, roundNumber)))
  if (config.categoryId === 'custom' && config.customWords.length > 0) {
    params.set('words', serializeCustomWords(config.customWords))
  }
  return params
}

export function buildShareUrl(
  config: GameConfig,
  roundNumber: number,
  origin = typeof window === 'undefined' ? '' : window.location.origin,
  pathname = typeof window === 'undefined' ? '/' : window.location.pathname,
): string {
  const params = buildShareSearchParams(config, roundNumber)
  const base = `${origin}${pathname}`.replace(/\/$/, '') || ''
  return `${base}/?${params.toString()}`
}

export function parseGameSearch(search: string): ParsedGameUrl | null {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  )
  const mode = params.get('mode')
  const code = normalizeGameCode(params.get('code') ?? '')
  if (mode && mode !== 'sync') return null
  if (!isValidGameCode(code)) return null

  const playerCount = clampPlayerCount(Number(params.get('players') ?? '8'))
  const categoryRaw = params.get('cat') ?? 'mix'
  const categoryId = isCategoryId(categoryRaw) ? categoryRaw : 'mix'
  const customWords = parseCustomWords(params.get('words') ?? '')
  const hintParam = params.get('hint')
  const roundNumber = Math.max(1, Math.floor(Number(params.get('round') ?? '1')) || 1)

  if (categoryId === 'custom' && customWords.length === 0) {
    return null
  }

  return {
    config: {
      gameCode: code,
      playerCount,
      imposterCount: clampImposterCount(
        Number(params.get('imposters') ?? '1'),
        playerCount,
      ),
      categoryId,
      customWords,
      hintEnabled: hintParam !== '0',
    },
    roundNumber,
  }
}

export function parseShareInput(raw: string): ParsedGameUrl | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    if (trimmed.includes('://') || trimmed.startsWith('?') || trimmed.includes('code=')) {
      const url = trimmed.includes('://')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://imposter.local')
      return parseGameSearch(url.search)
    }
  } catch {
    return null
  }
  return null
}
