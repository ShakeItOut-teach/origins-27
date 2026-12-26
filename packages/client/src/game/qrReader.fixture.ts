const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x > 255) x ^= 285;
}
const get = (list: readonly number[], index: number): number => list[index] ?? 0;
const exp = (power: number): number => get(EXP, ((power % 255) + 255) % 255);
const mul = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : exp(get(LOG, a) + get(LOG, b));
const inverse = (a: number): number => exp(255 - get(LOG, a));
const valueAt = (poly: readonly number[], x: number): number =>
  poly.reduceRight((sum, factor) => mul(sum, x) ^ factor, 0);
const syndromes = (word: readonly number[], check: number): number[] =>
  Array.from({ length: check }, (_, i) => word.reduce((sum, byte) => mul(sum, exp(i)) ^ byte, 0));

function locator(found: readonly number[]): { readonly poly: number[]; readonly size: number } {
  let poly = [1];
  let before = [1];
  let size = 0;
  let gap = 1;
  let last = 1;
  found.forEach((_, k) => {
    let delta = get(found, k);
    for (let i = 1; i <= size; i++) delta ^= mul(get(poly, i), get(found, k - i));
    if (delta === 0) {
      gap++;
      return;
    }
    const kept = [...poly];
    const factor = mul(delta, inverse(last));
    before.forEach((value, i) => {
      poly[i + gap] = get(poly, i + gap) ^ mul(factor, value);
    });
    poly = Array.from(poly.keys(), (at) => get(poly, at));
    if (2 * size > k) {
      gap++;
      return;
    }
    size = k + 1 - size;
    before = kept;
    last = delta;
    gap = 1;
  });
  return { poly, size };
}

function repair(word: number[], check: number): number {
  const found = syndromes(word, check);
  if (found.every((value) => value === 0)) return 0;
  const { poly, size } = locator(found);
  const omega = found.map((_, i) =>
    Array.from({ length: i + 1 }, (__, j) => mul(get(found, i - j), get(poly, j))).reduce(
      (a, b) => a ^ b,
      0,
    ),
  );
  let fixed = 0;
  word.forEach((byte, i) => {
    const root = exp(word.length - 1 - i);
    const back = inverse(root);
    if (valueAt(poly, back) !== 0) return;
    let slope = 0;
    for (let j = 1; j < poly.length; j += 2)
      slope ^= mul(get(poly, j), exp(get(LOG, back) * (j - 1)));
    word[i] = byte ^ mul(root, mul(valueAt(omega, back), inverse(slope)));
    fixed++;
  });
  if (fixed !== size || syndromes(word, check).some((value) => value !== 0))
    throw new Error("QR code illisible : trop d'erreurs");
  return fixed;
}

const PLANS: Readonly<Record<number, readonly [number, readonly number[]]>> = {
  1: [17, [9]],
  2: [28, [16]],
  3: [22, [13, 13]],
  4: [16, [9, 9, 9, 9]],
  5: [22, [11, 11, 12, 12]],
  6: [28, [15, 15, 15, 15]],
};
const FORMAT_SPOTS = [0, 1, 2, 3, 4, 5, 7, 8]
  .map((column): readonly [number, number] => [8, column])
  .concat([7, 5, 4, 3, 2, 1, 0].map((row): readonly [number, number] => [row, 8]));
const FLIPS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => (r * c) % 6 === 0,
  (r, c) => (r * c) % 6 < 3,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

type Dark = (row: number, column: number) => boolean;

function formatOf(dark: Dark): { readonly level: string; readonly mask: number } {
  const seen = FORMAT_SPOTS.reduce((bits, [r, c]) => (bits << 1) | (dark(r, c) ? 1 : 0), 0);
  const nearest = Array.from({ length: 32 }, (_, value) => {
    let rest = value << 10;
    for (let i = 14; i > 9; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
    const wrong = Array.from((((value << 10) | rest) ^ 0x5412 ^ seen).toString(2));
    return { value, off: wrong.filter((bit) => bit === "1").length };
  }).reduce((a, b) => (b.off < a.off ? b : a));
  if (nearest.off > 3) throw new Error("QR code illisible : format");
  return { level: "MLHQ".charAt(nearest.value >> 3), mask: nearest.value & 7 };
}

function wordsOf(dark: Dark, side: number, mask: number): number[] {
  const fixed: Dark = (r, c) =>
    r === 6 ||
    c === 6 ||
    (r < 9 && (c < 9 || c >= side - 8)) ||
    (r >= side - 8 && c < 9) ||
    (side > 21 && r >= side - 9 && r <= side - 5 && c >= side - 9 && c <= side - 5);
  const bits: number[] = [];
  let up = true;
  for (let c = side - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    for (let i = 0; i < side; i++) {
      const r = up ? side - 1 - i : i;
      for (const x of [c, c - 1])
        if (!fixed(r, x)) bits.push(dark(r, x) !== (FLIPS[mask]?.(r, x) === true) ? 1 : 0);
    }
    up = !up;
  }
  return Array.from({ length: Math.floor(bits.length / 8) }, (_, i) =>
    parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2),
  );
}

function unweave(words: readonly number[], sizes: readonly number[], check: number): number[][] {
  const blocks: number[][] = sizes.map(() => []);
  let next = 0;
  for (let i = 0; i < Math.max(...sizes); i++)
    blocks.forEach((block, b) => {
      if (i < get(sizes, b)) block.push(get(words, next++));
    });
  for (let i = 0; i < check; i++) for (const block of blocks) block.push(get(words, next++));
  return blocks;
}

export interface QrRead {
  readonly text: string;
  readonly level: string;
  readonly mask: number;
  readonly repaired: readonly number[];
  readonly limit: number;
}

export function readQr(grid: readonly (readonly boolean[])[]): QrRead {
  const side = grid.length;
  const dark: Dark = (r, c) => grid[r]?.[c] === true;
  const { level, mask } = formatOf(dark);
  const plan = PLANS[(side - 17) / 4];
  if (plan === undefined || level !== "H") throw new Error("QR code illisible : version");
  const [check, sizes] = plan;
  const blocks = unweave(wordsOf(dark, side, mask), sizes, check);
  const repaired = blocks.map((block) => repair(block, check));
  const bits = blocks
    .flatMap((block, b) => block.slice(0, get(sizes, b)))
    .map((byte) => byte.toString(2).padStart(8, "0"))
    .join("");
  if (!bits.startsWith("0100")) throw new Error("QR code illisible : mode");
  const length = parseInt(bits.slice(4, 12), 2);
  const bytes = Array.from({ length }, (_, i) => parseInt(bits.slice(12 + 8 * i, 20 + 8 * i), 2));
  return {
    text: new TextDecoder().decode(Uint8Array.from(bytes)),
    level,
    mask,
    repaired,
    limit: Math.floor(check / 2),
  };
}
