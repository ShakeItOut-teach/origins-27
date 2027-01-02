import { guideParts } from "./guideText";

const REGULAR: Readonly<Record<number, string>> = {
  23: "’'",
  24: "ijl",
  28: " \u00A0\u202FIîï.,:;",
  31: "f",
  33: "()",
  34: "t",
  35: "r",
  40: "-",
  44: "“”",
  50: "cksvxyzJç",
  56: "0123456789aeLàâéèêë?«»",
  57: "hnuùûü",
  59: "bdgopqôö",
  61: "FTZ",
  67: "ABEKPSVXYÉÈÀ",
  68: "+",
  72: "wCDHRUÇ",
  75: "N",
  78: "GOQ",
  86: "m",
  89: "æ",
  90: "M",
  94: "Wœ",
  100: "Œ",
};

const BOLD: Readonly<Record<number, string>> = {
  28: " \u00A0\u202Fijlîï.,",
  29: "’'",
  32: "I",
  33: ":;",
  37: "()",
  38: "f",
  39: "t",
  40: "r-",
  50: "z",
  56: "aceksvxyJàâçéèêë",
  58: "0123456789«»",
  61: "hnouFLTZôöùûü?",
  62: "bdgpq",
  67: "EPSVXYÉÈ",
  71: "+",
  72: "ABCKRUÀÇ",
  74: "D",
  77: "H",
  78: "GOQ",
  79: "N",
  80: "w",
  89: "æ",
  92: "m",
  94: "œ",
  96: "M",
  100: "WŒ",
};

const TEXT_PX = 15;
export const PICTURE_PX = 24;

const table = (rows: Readonly<Record<number, string>>): ReadonlyMap<string, number> =>
  new Map(
    Object.entries(rows).flatMap(([width, chars]) =>
      Array.from(chars).map((char) => [char, (Number(width) * TEXT_PX) / 100] as const),
    ),
  );
const WIDTHS = { regular: table(REGULAR), bold: table(BOLD) };

function widthOf(text: string, kind: keyof typeof WIDTHS): number {
  let width = 0;
  for (const char of text) {
    const one = WIDTHS[kind].get(char);
    if (one === undefined) throw new Error(`largeur inconnue : « ${char} » dans « ${text} »`);
    width += one;
  }
  return width;
}

export function guideLines(text: string, room: number): number {
  const words: number[] = [0];
  const add = (width: number): void => {
    words.push((words.pop() ?? 0) + width);
  };
  for (const { text: said, strong, sign } of guideParts(text)) {
    said.split(" ").forEach((word, index) => {
      if (index > 0) words.push(0);
      add(widthOf(word, strong ? "bold" : "regular"));
    });
    if (sign !== null) add(widthOf("\u00A0()", "regular") + PICTURE_PX);
  }
  const space = widthOf(" ", "bold");
  let lines = 1;
  let filled = 0;
  for (const word of words) {
    if (word > room) return Infinity;
    const next = filled === 0 ? word : filled + space + word;
    if (next > room) lines += 1;
    filled = next > room ? word : next;
  }
  return lines;
}
