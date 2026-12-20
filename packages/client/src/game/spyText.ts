/**
 * Ce que dit la ligne d'un espionnage dans les Récits (ADR 0146) : une phrase par chose que la
 * sonde a vue, rien de plus. Un espionnage déjoué dit seulement que la sonde est perdue. Tout
 * vient du rapport : ce qu'il ne garde pas n'est pas dit.
 */
import { TROOP_IDS } from "@o27/data";
import type { Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { fillText } from "./researchTree";
import { formatAmount, formatAway, formatCount, translate } from "./text";
import type { Lang } from "./text";

type Seen = NonNullable<Report["spy"]>;

const RESOURCES = ["sugar", "bricks", "proteins"] as const;

/** « A, B et C » : la liste dite par les textes, rien de collé dans le code (F-07). */
function listOf(lang: Lang, parts: readonly string[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  if (parts.length < 2) return parts[0] ?? "";
  const head = parts.slice(0, -1).reduce((a, b) => fillText(t("story.comma"), { a, b }));
  return fillText(t("story.and"), { a: head, b: parts.at(-1) ?? "" });
}

/**
 * Toutes les cellules filles vues, de la plus nombreuse à la moins nombreuse : un espionnage
 * complet n'en cache aucune sorte (le récit d'un combat, lui, s'en tient aux trois premières).
 */
function seenTroops(lang: Lang, troops: NonNullable<Seen["troops"]>): string {
  const t = (key: TextKey): string => translate(lang, key);
  const seen = TROOP_IDS.filter((id) => troops[id] > 0).sort((a, b) => troops[b] - troops[a]);
  const parts = seen.map((id) =>
    fillText(t("story.troops"), { n: formatCount(troops[id], lang), troop: t(`troop.${id}.name`) }),
  );
  return listOf(lang, parts);
}

function lootLine(lang: Lang, loot: NonNullable<Seen["loot"]>): string {
  const t = (key: TextKey): string => translate(lang, key);
  const items = RESOURCES.map((id) =>
    fillText(t("story.spy.lootItem"), {
      what: t(`resource.${id}`),
      n: formatAmount(loot[id], lang),
    }),
  );
  return fillText(t("story.spy.loot"), { list: listOf(lang, items) });
}

/** Les phrases d'un rapport d'espionnage, dans l'ordre de la fiche d'un rival. */
export function spyLines(lang: Lang, report: Report): string[] {
  const t = (key: TextKey): string => translate(lang, key);
  const seen = report.spy;
  if (report.kind !== "spy") return [];
  if (seen === undefined) return [t("spy.failed")];
  const n = (value: number): string => formatCount(value, lang);
  const lines = [fillText(t("story.spy.level"), { n: n(seen.level) })];
  if (seen.defense !== undefined) {
    lines.push(fillText(t("story.spy.defense"), { n: n(seen.defense) }));
  }
  if (seen.total !== undefined) {
    lines.push(fillText(t("story.spy.total"), { n: formatAmount(seen.total, lang) }));
  }
  if (seen.loot !== undefined) lines.push(lootLine(lang, seen.loot));
  if (seen.troops !== undefined) {
    lines.push(fillText(t("story.spy.troops"), { list: seenTroops(lang, seen.troops) }));
  } else if (seen.cells !== undefined) {
    lines.push(fillText(t("story.spy.cells"), { a: n(seen.cells.low), b: n(seen.cells.high) }));
  }
  if (seen.shieldUntil !== undefined) {
    // La protection au moment de l'espionnage : ce qu'il en restait alors.
    const left = seen.shieldUntil - report.at;
    lines.push(
      left > 0
        ? fillText(t("story.spy.shield"), { t: formatAway(left, lang) })
        : t("story.spy.open"),
    );
  }
  return lines;
}
