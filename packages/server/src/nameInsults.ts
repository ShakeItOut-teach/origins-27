import { bareWord, nameForm, nameWords } from "@o27/core";
import { BLOCKED } from "./chat";

const LONG = 5;
const ONLY_ALONE: ReadonlySet<string> = new Set(["conne", "nique", "niquer", "putes", "retard"]);
const ROOTS = [
  ...BLOCKED.filter((word) => word.length >= LONG && !ONLY_ALONE.has(word)),
  "conard",
  "encul",
  "fuck",
  "bullshit",
  "niqueta",
  "hitler",
  "pedophil",
];
const COMPOUNDS = [
  "filsdepute",
  "salepute",
  "grossepute",
  "saleconne",
  "grosseconne",
  "sucemabite",
  "niquetoi",
  "neonazi",
];
const SEA_OF: ReadonlySet<string> = new Set(["merde", "merdes"]);

const forms = (words: readonly string[]): ReadonlySet<string> => new Set(words.map(nameForm));
const ALONE = forms([...BLOCKED, "nazi", "nazis", "kkk"]);
const INSIDE = forms([...ROOTS, ...COMPOUNDS]);
const CUT = forms(ROOTS.filter((word) => !SEA_OF.has(word)));
const HARMLESS = forms([
  "mongolie",
  "mongolia",
  "autrichienne",
  "salopette",
  "negresco",
  "whittier",
  "whittler",
]);

const GAPS = /[\s’'-]+/u;
const PART_GAP = /(\p{Ll})(?=(?!I)\p{Lu}\p{Ll}{2})/gu;

function readings(text: string): readonly string[] {
  const twice = nameForm(text.replace(/(.)\1+/giu, "$1$1"));
  return [nameForm(text), twice, twice.replace(/(.)\1/gu, "$1")];
}

const isOneOf = (list: ReadonlySet<string>, text: string): boolean =>
  [text, bareWord(text)].flatMap(readings).some((form) => list.has(form));

function hidesInsult(part: string): boolean {
  let calm = nameForm(part);
  for (const word of HARMLESS) calm = calm.replaceAll(word, " ");
  return readings(calm).some((form) => [...INSIDE].some((word) => form.includes(word)));
}

const cutInsult = (words: readonly string[]): boolean =>
  words.some((_, from) =>
    words.slice(from + 1).some((__, more) => {
      const run = words.slice(from, from + more + 2);
      return isOneOf(CUT, run.join(""));
    }),
  );

export function insulting(name: string): boolean {
  const words = nameWords(name);
  const parts = name.replace(PART_GAP, "$1 ").split(GAPS);
  return (
    [...words, words.join("")].some((word) => isOneOf(ALONE, word)) ||
    parts.some(hidesInsult) ||
    cutInsult(words)
  );
}
