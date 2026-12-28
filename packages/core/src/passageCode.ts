export const PASSAGE_CODE_LENGTH = 8;
const HALF = PASSAGE_CODE_LENGTH / 2;

export function codeDigits(typed: string): string {
  return typed.replace(/\D/g, "").slice(0, PASSAGE_CODE_LENGTH);
}

export function codeShown(typed: string): string {
  const digits = codeDigits(typed);
  return digits.length <= HALF ? digits : `${digits.slice(0, HALF)}\u00a0${digits.slice(HALF)}`;
}

function weigh(digit: number, fromRight: number): number {
  if (fromRight % 2 === 0) return digit;
  return digit > 4 ? digit * 2 - 9 : digit * 2;
}

export function isPassageCode(typed: string): boolean {
  const digits = codeDigits(typed);
  if (digits.length !== PASSAGE_CODE_LENGTH) return false;
  const total = Array.from(digits)
    .reverse()
    .reduce((sum, digit, fromRight) => sum + weigh(Number(digit), fromRight), 0);
  return total % 10 === 0;
}

export function codeSpelled(code: string): string {
  return Array.from(code).join(" ");
}

export function passageCodeFrom(random: Uint8Array): string {
  const start = Array.from(random.slice(0, PASSAGE_CODE_LENGTH - 1), (byte) => String(byte % 10))
    .join("")
    .padEnd(PASSAGE_CODE_LENGTH - 1, "0");
  const last = Array.from({ length: 10 }, (_, digit) => `${start}${String(digit)}`);
  return last.find(isPassageCode) ?? `${start}0`;
}
