import { BLOCKED, blocked, plain } from "./chat";

const GLUED_MIN = 5;
const WHOLE_ONLY: ReadonlySet<string> = new Set(["nique", "niquer", "putes", "retard"]);
const GLUED = [
  ...BLOCKED.filter((word) => word.length >= GLUED_MIN && !WHOLE_ONLY.has(word)),
  "conard",
  "encul",
  "fuck",
  "bullshit",
  "niqueta",
  "hitler",
  "pedophil",
];
const WHOLE: ReadonlySet<string> = new Set(["nazi", "nazis", "kkk"]);
const HARMLESS = ["mongolie", "mongolia", "autrichienne", "salopette"];

const WORDS = /[\s’'-]+|(?<=\p{Ll})(?=\p{Lu})/u;
const EDGES = /^[x\d]+|[x\d]+$/giu;

function whole(word: string): boolean {
  return [word, word.replace(EDGES, "")].some((one) => blocked(one) || WHOLE.has(plain(one)));
}

export function insulting(name: string): boolean {
  const words = name.split(WORDS);
  const glued = words.join("");
  if ([...words, glued].some(whole)) return true;
  const simple = HARMLESS.reduce((text, word) => text.replaceAll(word, " "), plain(glued));
  const single = simple.replace(/(.)\1/g, "$1");
  return GLUED.some((word) => simple.includes(word) || single.includes(word));
}
