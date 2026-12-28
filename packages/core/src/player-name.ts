import { PLAYER_NAME, RESERVED_NAMES } from "@o27/data";
import { speciesGenera } from "./species";

type ShapeProblem = "characters" | "short" | "long" | "letters";
export type NameProblem = ShapeProblem | "reserved" | "latin";

export interface NameShape {
  readonly length: number;
  readonly problem: ShapeProblem | null;
}

const APOSTROPHES = /['‘’ʼ´`′]/gu;
const HYPHENS = /[‐‑‒–—−]/gu;
const SEPARATORS = /[\s’-]+/gu;
const WORD_GAPS = /[\s’'-]+/u;
const CASE_GAP = /(\p{Ll})(?=\p{Lu})/gu;
const WORD_EDGES = /^[x\d]+|[x\d]+$/giu;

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

export const nameWords = (name: string): readonly string[] =>
  name.replace(CASE_GAP, "$1 ").split(WORD_GAPS);

export const bareWord = (word: string): string => word.replace(WORD_EDGES, "");

const isLetter = (sign: string): boolean => /^[a-z]+$/.test(plainLetters(sign));
const isPlainSign = (sign: string): boolean => /^[0-9 ’-]$/.test(sign);

const stretched = (words: readonly string[]): string =>
  words
    .map((word) =>
      nameForm(word).replace(/(.)\1*/gu, (run, sign: string) => `${sign}{${String(run.length)},}`),
    )
    .join("|");

const TEAM = RESERVED_NAMES.inside.map(nameForm);
const TEAM_INSIDE = new RegExp(stretched(RESERVED_NAMES.inside), "u");
const TEAM_WHOLE = new RegExp(`^(?:${stretched(RESERVED_NAMES.whole)})$`, "u");
const HARMLESS = new RegExp(stretched(RESERVED_NAMES.harmless), "gu");

function teamAcross(words: readonly string[]): boolean {
  return words.some((word, at) => {
    const bare = bareWord(word);
    const onward = nameForm(words.slice(at).join(""));
    const upTo = nameForm([...words.slice(0, at), bare].join(""));
    return TEAM.some(
      (team) =>
        (team.length > nameForm(word).length && onward.startsWith(team)) ||
        (team.length > nameForm(bare).length && upTo.endsWith(team)),
    );
  });
}

function reserved(name: string): boolean {
  const words = nameWords(name);
  const readings = [...name.split(WORD_GAPS), ...words];
  return (
    readings.some((word) => TEAM_INSIDE.test(nameForm(word).replace(HARMLESS, " "))) ||
    readings.some((word) => [word, bareWord(word)].some((one) => TEAM_WHOLE.test(nameForm(one)))) ||
    teamAcross(words)
  );
}

const looseForm = (text: string): string =>
  nameForm(text)
    .replace(/[sk]/gu, "c")
    .replace(/y/gu, "i")
    .replace(/(.)\1+/gu, "$1");

const robotForm = (text: string): string => looseForm(nameForm(text).replace(/r+n+/gu, "m"));

const signBySign = (word: string): string =>
  Array.from(word, (sign) => plainLetters(sign).slice(0, 1)).join("");

const oneSlip = (word: string): string =>
  Array.from(word, (sign, at) => {
    const before = word.slice(0, at);
    const after = word.slice(at + 1);
    const swapped = after.slice(0, 1) + sign + after.slice(1);
    return [`${before}.?${after}`, `${before}.${sign}${after}`, before + swapped].join("|");
  }).join("|");

let robots: { readonly near: RegExp; readonly split: RegExp } | undefined;

function robotPatterns() {
  const form = robotForm(RESERVED_NAMES.robot);
  return { near: new RegExp(oneSlip(form), "u"), split: new RegExp(`^${form}c?$`, "u") };
}

function likeRobot(name: string): boolean {
  robots ??= robotPatterns();
  const { near, split } = robots;
  const words = nameWords(name.replace(/\d+$/u, ""));
  return words.some(
    (word, from) =>
      [word, signBySign(word)].some(
        (one) =>
          near.test(robotForm(one)) ||
          near.test(looseForm(one)) ||
          near.test(looseForm(nameForm(one).replace(/(pe+[csk].*?)r+n/u, "$1m"))),
      ) || words.some((_, to) => split.test(robotForm(words.slice(from, to + 1).join("")))),
  );
}

let genera: readonly string[] | undefined;

function ofTheGame(name: string): boolean {
  genera ??= speciesGenera().map(nameForm);
  const form = nameForm(name);
  return likeRobot(name) || genera.some((genus) => form.startsWith(genus));
}

function shapeProblem(signs: readonly string[]): ShapeProblem | null {
  const letters = signs.filter(isLetter).length;
  if (signs.some((sign) => !isLetter(sign) && !isPlainSign(sign))) return "characters";
  if (signs.length < PLAYER_NAME.minLength) return "short";
  if (signs.length > PLAYER_NAME.maxLength) return "long";
  return letters < PLAYER_NAME.minLetters ? "letters" : null;
}

export function nameShape(typed: string): NameShape {
  const signs = Array.from(tidyName(typed));
  return { length: signs.length, problem: shapeProblem(signs) };
}

export function nameProblem(typed: string): NameProblem | null {
  const { problem } = nameShape(typed);
  if (problem !== null) return problem;
  const name = tidyName(typed);
  if (reserved(name)) return "reserved";
  return ofTheGame(name) ? "latin" : null;
}
