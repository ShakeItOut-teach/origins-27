import type { TextKey } from "@o27/data";
import { line, signed } from "./facts";
import type { Fact } from "./facts";
import { fillText, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export function listText(lang: Lang, parts: readonly string[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  if (parts.length < 2) return parts[0] ?? "";
  const head = parts.slice(0, -1).reduce((a, b) => fillText(t("story.comma"), { a, b }));
  return fillText(t("story.and"), { a: head, b: parts.at(-1) ?? "" });
}

function lostCells(lang: Lang, n: number): string {
  if (n === 0) return translate(lang, "story.return.none");
  return fillText(translate(lang, `reports.cells.${pluralForm(n, lang)}`), {
    n: formatCount(n, lang),
  });
}

export function lostFact(lang: Lang, lost: number): Fact {
  return {
    label: lostCells(lang, lost),
    parts: [{ icon: line("fallen"), text: signed(lang, -lost) }],
  };
}
