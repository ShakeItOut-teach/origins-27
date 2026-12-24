/**
 * Ce que dit la ligne d'un espionnage dans les Récits (ADR 0146) : un fait par chose que la sonde a
 * vue, en icône et en chiffre (G-60), sa phrase gardée pour les lecteurs d'écran. Un espionnage
 * déjoué dit seulement que la sonde est perdue. Tout vient du rapport : ce qu'il ne garde pas
 * n'est pas dit.
 */
import { RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { line, signed, troopIcon } from "./facts";
import type { Fact } from "./facts";
import { listText } from "./battleWords";
import { fillText, formatAmount, formatCount, formatCountdown, translate } from "./text";
import type { Lang } from "./text";

type Seen = NonNullable<Report["spy"]>;

export interface SeenFact extends Fact {
  readonly kind: "level" | "defense" | "total" | "loot" | "troops" | "shield";
}

function troopsFact(lang: Lang, troops: NonNullable<Seen["troops"]>): SeenFact {
  const t = (key: TextKey): string => translate(lang, key);
  const seen = TROOP_IDS.filter((id) => troops[id] > 0).sort((a, b) => troops[b] - troops[a]);
  // Aucune cellule fille à la maison : l'icône et le zéro, jamais une case vide.
  if (seen.length === 0) {
    const zero = formatCount(0, lang);
    return {
      kind: "troops",
      label: fillText(t("story.spy.troops"), { list: zero }),
      parts: [{ icon: line("cells"), text: zero }],
    };
  }
  const said = seen.map((id) =>
    fillText(t("story.troops"), { n: formatCount(troops[id], lang), troop: t(`troop.${id}.name`) }),
  );
  return {
    kind: "troops",
    label: fillText(t("story.spy.troops"), { list: listText(lang, said) }),
    parts: seen.map((id) => ({ icon: troopIcon(id), text: formatCount(troops[id], lang) })),
  };
}

function lootFact(lang: Lang, loot: NonNullable<Seen["loot"]>): SeenFact {
  const t = (key: TextKey): string => translate(lang, key);
  const items = RESOURCE_IDS.map((id) =>
    fillText(t("story.spy.lootItem"), {
      what: t(`resource.${id}`),
      n: formatAmount(loot[id], lang),
    }),
  );
  return {
    kind: "loot",
    label: fillText(t("story.spy.loot"), { list: listText(lang, items) }),
    parts: [
      { icon: line("loot") },
      ...RESOURCE_IDS.map((id) => ({ icon: line(id), text: formatAmount(loot[id], lang) })),
    ],
  };
}

/** La protection au moment de l'espionnage : ce qu'il en restait alors, ou aucune. */
function shieldFact(lang: Lang, at: number, until: number): SeenFact {
  const t = (key: TextKey): string => translate(lang, key);
  const left = until - at;
  if (left <= 0) {
    return {
      kind: "shield",
      label: t("story.spy.open"),
      parts: [{ icon: line("protection"), text: formatCount(0, lang) }],
    };
  }
  const time = formatCountdown(left, lang);
  return {
    kind: "shield",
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
  return seenFacts(lang, seen, report.at);
}

export function seenFacts(lang: Lang, seen: Seen, at: number): SeenFact[] {
  const t = (key: TextKey): string => translate(lang, key);
  const n = (value: number): string => formatCount(value, lang);
  const facts: SeenFact[] = [
    {
      kind: "level",
      label: fillText(t("story.spy.level"), { n: n(seen.level) }),
      parts: [{ icon: line("spy"), level: seen.level }],
    },
  ];
  if (seen.defense !== undefined) {
    facts.push({
      kind: "defense",
      label: fillText(t("story.spy.defense"), { n: n(seen.defense) }),
      parts: [{ icon: line("defense"), text: n(seen.defense) }],
    });
  }
  if (seen.total !== undefined) {
    const total = formatAmount(seen.total, lang);
    facts.push({
      kind: "total",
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
      kind: "troops",
      label: fillText(t("story.spy.cells"), range),
      parts: [{ icon: line("cells"), text: fillText(t("story.range"), range) }],
    });
  }
  if (seen.shieldUntil !== undefined) facts.push(shieldFact(lang, at, seen.shieldUntil));
  return facts;
}
