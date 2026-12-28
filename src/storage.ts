type StorageKind = 'local' | 'session'

function store(kind: StorageKind): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

export function readStorage(kind: StorageKind, key: string): string | null {
  try {
    return store(kind)?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function writeStorage(kind: StorageKind, key: string, value: string): boolean {
  try {
    store(kind)?.setItem(key, value)
    return store(kind) !== null
  } catch {
    return false
  }
}

export function removeStorage(kind: StorageKind, key: string): void {
  try {
    store(kind)?.removeItem(key)
  } catch {
    // Private mode or blocked storage should never crash the game.
  }
}

export function readJson<T>(kind: StorageKind, key: string): T | null {
  const raw = readStorage(kind, key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
