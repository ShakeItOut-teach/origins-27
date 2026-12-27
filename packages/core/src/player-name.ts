import { PLAYER_NAME, RESERVED_NAMES } from "@o27/data";
import { organismNames } from "./rival-draws";
import { speciesGenera } from "./species";

export type NameProblem = "characters" | "short" | "long" | "letters" | "reserved" | "latin";

const APOSTROPHES = /['‘’ʼ´`′]/gu;
const HYPHENS = /[‐‑‒–—−]/gu;
const SEPARATORS = /[\s’-]+/gu;

const LETTERS: Readonly<Record<string, string>> = {
  æ: "ae",
  œ: "oe",
  ß: "ss",
  ø: "o",
  đ: "d",
  ð: "d",
  þ: "th",
  ħ: "h",
  ł: "l",
  ŧ: "t",
  ŋ: "n",
  ı: "i",
};

const LOOKALIKES: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  l: "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
};

export function tidyName(typed: string): string {
  return typed
    .normalize("NFC")
    .replace(APOSTROPHES, "’")
    .replace(HYPHENS, "-")
    .replace(/\s+/gu, " ")
    .trim();
}

function plainLetters(text: string): string {
  const bare = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return Array.from(bare, (sign) => LETTERS[sign] ?? sign).join("");
}

export function nameForm(name: string): string {
  const plain = plainLetters(tidyName(name)).replace(SEPARATORS, "");
  return Array.from(plain, (sign) => LOOKALIKES[sign] ?? sign).join("");
}

const isLetter = (sign: string): boolean => /^[a-z]+$/.test(plainLetters(sign));
const isPlainSign = (sign: string): boolean => /^[0-9 ’-]$/.test(sign);

function reserved(name: string): boolean {
  const harmless = RESERVED_NAMES.harmless.reduce(
    (form, word) => form.replaceAll(nameForm(word), " "),
    nameForm(name),
  );
  const words = name.split(SEPARATORS).map(nameForm);
  return (
    RESERVED_NAMES.inside.some((word) => harmless.includes(nameForm(word))) ||
    RESERVED_NAMES.whole.some((word) => words.includes(nameForm(word)))
  );
}

let gameNames:
  { readonly organisms: ReadonlySet<string>; readonly genera: readonly string[] } | undefined;

function ofTheGame(name: string): boolean {
  gameNames ??= {
    organisms: new Set(organismNames().map(nameForm)),
    genera: speciesGenera().map(nameForm),
  };
  const form = nameForm(name);
  return gameNames.organisms.has(form) || gameNames.genera.some((genus) => form.startsWith(genus));
}

export function nameProblem(typed: string): NameProblem | null {
  const name = tidyName(typed);
  const signs = Array.from(name);
  const letters = signs.filter(isLetter).length;
  if (signs.some((sign) => !isLetter(sign) && !isPlainSign(sign))) return "characters";
  if (signs.length < PLAYER_NAME.minLength) return "short";
  if (signs.length > PLAYER_NAME.maxLength) return "long";
  if (letters < PLAYER_NAME.minLetters) return "letters";
  if (reserved(name)) return "reserved";
  return ofTheGame(name) ? "latin" : null;
}
