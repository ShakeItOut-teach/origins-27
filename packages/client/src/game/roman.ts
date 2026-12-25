/** Les chiffres romains, comme dans un sommaire d'atlas. */
const LETTERS: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Un nombre en chiffres romains. */
export function roman(value: number): string {
  let left = value;
  let text = "";
  for (const [step, letters] of LETTERS) {
    while (left >= step) {
      text += letters;
      left -= step;
    }
  }
  return text;
}

export function chapterNumeral(chapter: number): string {
  return roman(chapter + 1);
}

/** Le rang `index + 1` en chiffres romains ; au-delà du douzième, en chiffres. */
export function romanRank(index: number): string {
  return index < 12 ? roman(index + 1) : String(index + 1);
}
