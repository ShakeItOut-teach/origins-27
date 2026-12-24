export function marginSpan(
  value: number,
  margin: number,
): { readonly low: number; readonly high: number } {
  return {
    low: Math.floor((value * (100 - margin)) / 100),
    high: Math.ceil((value * (100 + margin)) / 100),
  };
}

export function cellsSeen(
  cells: number,
  margin: number | null,
): { readonly troopsLow: number; readonly troopsHigh: number } {
  if (margin === null) return { troopsLow: 0, troopsHigh: 0 };
  const { low, high } = marginSpan(cells, margin);
  return { troopsLow: low, troopsHigh: high };
}
