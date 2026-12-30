const KEY = 'kdata.lastWorkspace'

/** Remembers the workspace the user last opened so the picker can be dismissed back to it. */
export function rememberWorkspace(id: string): void {
  try {
    window.localStorage.setItem(KEY, id)
  } catch {
    // Storage can be unavailable (private mode); the picker then simply cannot be dismissed.
  }
}

export function lastWorkspace(): string | null {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}
