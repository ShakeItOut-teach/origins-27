import { bareWord, nameForm, nameWords } from "@o27/core/player-name";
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
const ONLY_INSIDE = "filsdepute";
const COMPOUNDS = [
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
const ALONE = forms([...BLOCKED, ...COMPOUNDS, "nazi", "nazis", "kkk"]);
const INSIDE = forms([...ROOTS, ...COMPOUNDS, ONLY_INSIDE]);
const EDGE = forms(ROOTS);
const CUT = forms(ROOTS.filter((word) => !SEA_OF.has(word)));
const HARMLESS = forms([
  "mongolie",
  "mongolia",
  "autrichienne",
  "salopette",
  "negresco",
  "whittier",
  "whittler",
  "encuisine",
  "encuisse",
  "encuisson",
  "encuivre",
  "encuirasse",
  "encuiller",
]);

const GAPS = /[\s’'-]+/u;
const X_EDGES = /^x+|x+$/giu;
const SEA_OF_WORDS = /mer de/u;
const PART_GAP = /(\p{Ll})(?=(?!I)\p{Lu}\p{Ll}{2})/gu;

function readings(text: string): readonly string[] {
  const twice = nameForm(text.replace(/(.)\1+/giu, "$1$1"));
  return [nameForm(text), twice, twice.replace(/(.)\1/gu, "$1")];
}

const trims = (text: string): readonly string[] => [
  text,
  text.replace(X_EDGES, ""),
  bareWord(text),
];

const isOneOf = (list: ReadonlySet<string>, text: string): boolean =>
  trims(text)
    .flatMap(readings)
    .some((form) => list.has(form));

function matches(
  list: ReadonlySet<string>,
  text: string,
  fits: (form: string, word: string) => boolean,
): boolean {
  let calm = nameForm(text);
  for (const word of HARMLESS) calm = calm.replaceAll(word, " ");
  return readings(calm).some((form) => [...list].some((word) => fits(form, word)));
}

const hidesInsult = (part: string): boolean =>
  matches(INSIDE, part, (form, word) => form.includes(word));

function edgeInsult(whole: string): boolean {
  const words = nameWords(whole);
  const list = SEA_OF_WORDS.test(words.map(nameForm).join(" ")) ? CUT : EDGE;
  return words.some(
    (_, at) =>
      matches(list, words.slice(at).join(""), (form, word) => form.startsWith(word)) ||
      matches(list, words.slice(0, at + 1).join(""), (form, word) => form.endsWith(word)),
  );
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
  const wholes = name.split(GAPS);
  const parts = name.replace(PART_GAP, "$1 ").split(GAPS);
  return (
    [...words, ...wholes, words.join("")].some((word) => isOneOf(ALONE, word)) ||
    parts.some(hidesInsult) ||
    wholes.flatMap(trims).some(edgeInsult) ||
    cutInsult(words)
  );
}
