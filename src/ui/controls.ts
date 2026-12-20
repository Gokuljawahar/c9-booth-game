export function climbHeld(keys: readonly boolean[], pointers: readonly { isDown: boolean; primaryDown: boolean }[]): boolean {
  return keys.some(Boolean) || pointers.some(pointer => pointer.isDown && pointer.primaryDown);
}

/** Six cards per page, three columns; horizontal arrows wrap through all pages. */
export function moveSelection(selected: number, count: number, key: string): number {
  if (count === 0) return -1;
  const delta = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 } as Record<string, number>)[key] ?? 0;
  return (selected + delta % count + count) % count;
}
export function numberedSelection(key: string, selected: number, count: number): number | null {
  if (!/^[1-6]$/.test(key)) return null;
  const index = Math.floor(Math.max(0, selected) / 6) * 6 + Number(key) - 1;
  return index < count ? index : null;
}
