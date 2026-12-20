/**
 * Ce que dit la ligne d'un espionnage dans les Récits (ADR 0146) : un fait par chose que la sonde a
 * vue, en icône et en chiffre (G-60), sa phrase gardée pour les lecteurs d'écran. Un espionnage
 * déjoué dit seulement que la sonde est perdue. Tout vient du rapport : ce qu'il ne garde pas
 * n'est pas dit.
 */
import { TROOP_IDS } from "@o27/data";
import type { Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { line, signed, troopIcon } from "./facts";
import type { Fact } from "./facts";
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
function troopsFact(lang: Lang, troops: NonNullable<Seen["troops"]>): Fact {
  const t = (key: TextKey): string => translate(lang, key);
  const seen = TROOP_IDS.filter((id) => troops[id] > 0).sort((a, b) => troops[b] - troops[a]);
  const said = seen.map((id) =>
    fillText(t("story.troops"), { n: formatCount(troops[id], lang), troop: t(`troop.${id}.name`) }),
  );
  return {
    label: fillText(t("story.spy.troops"), { list: listOf(lang, said) }),
    parts: seen.map((id) => ({ icon: troopIcon(id), text: formatCount(troops[id], lang) })),
  };
}

function lootFact(lang: Lang, loot: NonNullable<Seen["loot"]>): Fact {
  const t = (key: TextKey): string => translate(lang, key);
  const items = RESOURCES.map((id) =>
    fillText(t("story.spy.lootItem"), {
      what: t(`resource.${id}`),
      n: formatAmount(loot[id], lang),
    }),
  );
  return {
    label: fillText(t("story.spy.loot"), { list: listOf(lang, items) }),
    parts: [
      { icon: line("loot") },
      ...RESOURCES.map((id) => ({ icon: line(id), text: formatAmount(loot[id], lang) })),
    ],
  };
}

/** La protection au moment de l'espionnage : ce qu'il en restait alors, ou aucune. */
function shieldFact(lang: Lang, report: Report, until: number): Fact {
  const t = (key: TextKey): string => translate(lang, key);
  const left = until - report.at;
  if (left <= 0) {
    return {
      label: t("story.spy.open"),
      parts: [{ icon: line("protection"), text: formatCount(0, lang) }],
    };
  }
  const time = formatAway(left, lang);
  return {
    label: fillText(t("story.spy.shield"), { t: time }),
    parts: [{ icon: line("protection"), text: time }],
  };
}

/** Les faits d'un rapport d'espionnage, dans l'ordre de la fiche d'un rival. */
export function spyFacts(lang: Lang, report: Report): Fact[] {
  const t = (key: TextKey): string => translate(lang, key);
  const seen = report.spy;
  if (report.kind !== "spy") return [];
  if (seen === undefined) {
    return [{ label: t("spy.failed"), parts: [{ icon: line("spy"), text: signed(lang, -1) }] }];
  }
  const n = (value: number): string => formatCount(value, lang);
  const facts: Fact[] = [
    {
      label: fillText(t("story.spy.level"), { n: n(seen.level) }),
      parts: [{ icon: line("spy"), level: seen.level }],
    },
  ];
  if (seen.defense !== undefined) {
    facts.push({
      label: fillText(t("story.spy.defense"), { n: n(seen.defense) }),
      parts: [{ icon: line("defense"), text: n(seen.defense) }],
    });
  }
  if (seen.total !== undefined) {
    const total = formatAmount(seen.total, lang);
    facts.push({
      label: fillText(t("story.spy.total"), { n: total }),
      parts: [{ icon: line("total"), text: total }],
    });
  }
  if (seen.loot !== undefined) facts.push(lootFact(lang, seen.loot));
  if (seen.troops !== undefined) {
    facts.push(troopsFact(lang, seen.troops));
  } else if (seen.cells !== undefined) {
    const range = { a: n(seen.cells.low), b: n(seen.cells.high) };
    facts.push({
      label: fillText(t("story.spy.cells"), range),
      parts: [{ icon: line("cells"), text: fillText(t("story.range"), range) }],
    });
  }
  if (seen.shieldUntil !== undefined) facts.push(shieldFact(lang, report, seen.shieldUntil));
  return facts;
}

/** Les phrases d'un rapport d'espionnage : ce qu'entend un lecteur d'écran. */
export function spyLines(lang: Lang, report: Report): string[] {
  return spyFacts(lang, report).map((fact) => fact.label);
}
