/**
 * Whether the tab now shows another account than before: data cached for the old one must go. The first answer
 * (undefined before) is no change, and a session that stays the same isn't one either.
 */
export function accountChanged(before: string | null | undefined, now: string | null | undefined): boolean {
  if (before === undefined || now === undefined) return false
  return before !== now
}
