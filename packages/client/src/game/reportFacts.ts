/**
 * Un rapport de la liste des Récits, en icônes et en chiffres (ADR 0146, G-60) : la sorte du
 * rapport et son issue en icônes, le nom d'en face, ce qu'il a rapporté ou coûté. Chaque fait
 * garde sa phrase, le titre d'avant compris, pour les lecteurs d'écran.
 */
import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { line, signed } from "./facts";
import type { Fact, FactLine, FactPart } from "./facts";
import { fillText } from "./researchTree";
import { reportTitle, turnbackWhy } from "./reportText";
import { lostCells } from "./storyText";
import { formatAmount, formatAway, formatCount, formatSigned, translate } from "./text";
import type { Lang } from "./text";

const RESOURCES = ["sugar", "bricks", "proteins"] as const;

/** L'icône de chaque sorte de rapport : une chasse est une attaque, un Léviathan une défense. */
const KIND_ICON: Readonly<Record<Report["kind"], FactLine>> = {
  raid: "attack",
  hunt: "attack",
  defense: "defense",
  leviathan: "defense",
  escort: "ally",
  spy: "spy",
  harvest: "harvest",
  famine: "famine",
  turnback: "turnback",
};

/** Les rapports qui se gagnent ou se perdent : leur issue a son icône, en plus de sa couleur. */
const WITH_OUTCOME: readonly Report["kind"][] = [
  "raid",
  "hunt",
  "defense",
  "leviathan",
  "escort",
  "spy",
];

/** Le nom d'en face, s'il en a un : un rival, ou le Léviathan ; une proie n'a pas de nom. */
function nameOf(lang: Lang, state: PlayerState, report: Report): string | null {
  const t = (key: TextKey): string => translate(lang, key);
  if (report.kind === "leviathan" || (report.kind === "hunt" && report.who.startsWith("e:"))) {
    return t("story.kind.leviathan");
  }
  if (report.kind === "hunt" || report.kind === "harvest" || report.kind === "famine") return null;
  return rivalName(state, report.who) || t("reports.someone");
}

/** Le titre d'un rapport : sa phrase pour les lecteurs d'écran, ses icônes et le nom à l'écran. */
export function reportHead(lang: Lang, state: PlayerState, report: Report): Fact {
  const name = nameOf(lang, state, report);
  const parts: FactPart[] = [{ icon: line(KIND_ICON[report.kind]) }];
  if (WITH_OUTCOME.includes(report.kind)) parts.push({ icon: line(report.won ? "won" : "beaten") });
  if (name !== null) parts.push({ name });
  return { label: reportTitle(lang, state, report), parts };
}

/** « 12 min » à l'écran, « il y a 12 min » à voix haute. */
export function reportAgo(lang: Lang, state: PlayerState, at: number): Fact {
  const ago = formatAway(state.now - at, lang);
  return { label: translate(lang, "reports.ago").replace("{t}", ago), parts: [{ text: ago }] };
}

/** Ce rapport raconte-t-il une perte de réserves plutôt qu'un gain ? */
function isTaken(report: Report): boolean {
  return !report.won && (report.kind === "defense" || report.kind === "leviathan");
}

/** Ce qui a été gagné ou pris, les cellules filles perdues, ce que la réserve pleine a laissé. */
export function reportGains(lang: Lang, report: Report): Fact[] {
  const t = (key: TextKey): string => translate(lang, key);
  const taken = isTaken(report);
  const facts: Fact[] = RESOURCES.filter((id) => report[id] > 0).map((id) => {
    const value = formatSigned(taken ? -report[id] : report[id], lang);
    return {
      label: fillText(t("story.spy.lootItem"), { what: t(`resource.${id}`), n: value }),
      parts: [{ icon: line(id), text: value }],
    };
  });
  if (report.troops > 0) {
    facts.push({
      label: lostCells(lang, report.troops),
      parts: [{ icon: line("fallen"), text: signed(lang, -report.troops) }],
    });
  }
  if (report.lost > 0) {
    const amount = formatAmount(report.lost, lang);
    facts.push({
      label: fillText(t("story.return.overflow"), { n: amount }),
      parts: [{ icon: line("full"), text: amount }],
    });
  }
  return facts;
}

/** Pourquoi le rival annoncé a fait demi-tour : sa nuit, une alliance, ou rien à montrer de plus. */
const TURNBACK_ICON: Readonly<Record<string, FactLine>> = {
  night: "protection",
  ally: "ally",
};

/** Un demi-tour : aucun combat, rien de pris ; la raison en icône quand elle en a une. */
export function turnbackFact(lang: Lang, report: Report): Fact | null {
  const why = turnbackWhy(lang, report);
  if (why === null) return null;
  const reason = TURNBACK_ICON[report.reason ?? "away"];
  return {
    label: why,
    parts: [
      ...(reason === undefined ? [] : [{ icon: line(reason) }]),
      { icon: line("loot"), text: formatCount(0, lang) },
    ],
  };
}

/** Des récoltes rentrées à la suite : l'icône de la récolte, et combien. */
export function harvestGroupHead(lang: Lang, count: number): Fact {
  return {
    label: translate(lang, "reports.harvestGroup").replace("{n}", String(count)),
    parts: [{ icon: line("harvest"), text: formatCount(count, lang) }],
  };
}
