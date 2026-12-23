import type { TextKey } from "@o27/data";
import { fillText, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export function listText(lang: Lang, parts: readonly string[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  if (parts.length < 2) return parts[0] ?? "";
  const head = parts.slice(0, -1).reduce((a, b) => fillText(t("story.comma"), { a, b }));
  return fillText(t("story.and"), { a: head, b: parts.at(-1) ?? "" });
}

export function lostCells(lang: Lang, n: number): string {
  return fillText(translate(lang, `reports.cells.${pluralForm(n, lang)}`), {
    n: formatCount(n, lang),
  });
}
