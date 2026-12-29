export function trailAfter<T>(
  trail: readonly T[],
  from: T,
  to: T,
  isSame: (one: T, other: T) => boolean = Object.is,
): readonly T[] {
  if (isSame(from, to)) return trail;
  const at = trail.findIndex((one) => isSame(one, to));
  return at === -1 ? [...trail, from] : trail.slice(0, at);
}
