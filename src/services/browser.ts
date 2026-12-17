// Thin wrappers around blocking browser dialogs and the clipboard, so components don't
// depend on window globals directly.

export function askConfirmation(message: string): boolean {
  return window.confirm(message)
}

/** Copies text to the clipboard; falls back to a prompt the user can copy from. Returns whether it was copied. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    window.prompt('Copy this link:', text)
    return false
  }
}

/** Removes the hash from the address bar without reloading or adding a history entry. */
export function clearLocationHash(): void {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}
