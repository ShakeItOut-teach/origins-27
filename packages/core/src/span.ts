export function marginSpan(
  value: number,
  margin: number,
): { readonly low: number; readonly high: number } {
  return {
    low: Math.floor((value * (100 - margin)) / 100),
    high: Math.ceil((value * (100 + margin)) / 100),
  };
}
