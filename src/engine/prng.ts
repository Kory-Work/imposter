/** FNV-1a 32-bit hash so string seeds become stable integers. */
export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Small, fast, deterministic PRNG. Same seed always yields the same stream. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let next = Math.imul(state ^ (state >>> 15), 1 | state)
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

export function rngFromSeed(seed: string): () => number {
  return mulberry32(hashString(seed))
}

/** Fisher–Yates shuffle using a provided RNG. Does not mutate the input. */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const current = copy[i]!
    copy[i] = copy[j]!
    copy[j] = current
  }
  return copy
}

export function pickIndex(length: number, rng: () => number): number {
  if (length <= 0) {
    throw new Error('Cannot pick from an empty list')
  }
  return Math.floor(rng() * length)
}
