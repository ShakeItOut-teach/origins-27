/** Les rangs en chiffres romains, comme dans un sommaire d'atlas ; au-delà de la table, en chiffres. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Le rang `index + 1` en chiffres romains. */
export function romanRank(index: number): string {
  return ROMAN[index] ?? String(index + 1);
}
