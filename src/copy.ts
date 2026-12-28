import { rngFromSeed } from './engine/prng.ts'

const CREW_LINES = [
  'Guard this word like the last slice.',
  'You know the secret. Act casual. Too casual is suspicious.',
  'One-word clues only. Save the TED Talk.',
  'If you giggle, they win.',
  'Blend in. You are a regular person who definitely knows this.',
]

const IMPOSTER_LINES = [
  'You know nothing. Smile anyway.',
  'Welcome to improv night. The topic is confidence.',
  'Nod like you get it. You do not get it.',
  'Your job is chaos with good posture.',
  'If they ask follow-ups, become a poet.',
]

const START_LINES = [
  'Make it weird.',
  'Keep the clue short and the eyebrows calm.',
  'No speeches. One word. Go.',
  'Set the tone. Preferably a confusing one.',
]

const HANDOFF_LINES = [
  'No peeking. We will know. We always know.',
  'Eyes on the ceiling. Phone stays face down.',
  'Pass it like a secret, not a hot potato. Actually, maybe a hot potato.',
  'If you peek, the goose sees you.',
]

function pickLine(lines: readonly string[], seed: string): string {
  const rng = rngFromSeed(seed)
  return lines[Math.floor(rng() * lines.length)]!
}

export function crewFlavor(gameCode: string, roundNumber: number): string {
  return pickLine(CREW_LINES, `${gameCode}|r${roundNumber}|crew-line`)
}

export function imposterFlavor(gameCode: string, roundNumber: number): string {
  return pickLine(IMPOSTER_LINES, `${gameCode}|r${roundNumber}|imposter-line`)
}

export function startFlavor(gameCode: string, roundNumber: number): string {
  return pickLine(START_LINES, `${gameCode}|r${roundNumber}|start-line`)
}

export function handoffFlavor(
  gameCode: string,
  roundNumber: number,
  seat: number,
): string {
  return pickLine(HANDOFF_LINES, `${gameCode}|r${roundNumber}|handoff|${seat}`)
}
