/** Stable unique-id helper wrapping `crypto.randomUUID`. */
export function newId(): string {
  return crypto.randomUUID();
}
