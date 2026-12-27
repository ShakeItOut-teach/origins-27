import { isSpecimen, onLand, rivalName } from "@o27/core";
import type { Battle, PlayerState, Raid, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { landWordKey, zoneEventKeys } from "./eventNames";
import { organismName } from "./organismName";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

type NamePlace = "alone" | "inSentence";

export function rivalOrUnknown(
  lang: Lang,
  state: PlayerState,
  id: string,
  place: NamePlace,
  at?: number,
): string {
  const fallback = place === "alone" ? "battle.camp.unknown" : "reports.someone";
  return organismName(lang, rivalName(state, id, at)) || translate(lang, fallback);
}

export function foeTime(report: Report): number {
  const simulated = report.battle !== undefined && isFoeSimulated(report.battle);
  return simulated || report.kind === "turnback" ? 0 : report.at;
}

export function isFoeSimulated(battle: Battle): boolean {
  const foe = battle.mine === "attacker" ? battle.defender : battle.attacker;
  return foe.lossPercent === null;
}

export function raidTime(raid: Raid): number {
  return raid.versus === undefined ? 0 : Number.POSITIVE_INFINITY;
}

function metPlayer({ battle, spy }: Report): boolean {
  return battle === undefined ? spy?.total !== undefined : !isFoeSimulated(battle);
}

export function playerLeft(state: PlayerState, report: Report): boolean {
  return metPlayer(report) && isSpecimen(rivalName(state, report.who, foeTime(report)));
}

export function raidFoe(state: PlayerState, raid: Raid): string {
  const left = raid.versus !== undefined && isSpecimen(rivalName(state, raid.rival));
  return left ? "" : raid.rival;
}

function foeNamed(lang: Lang, state: PlayerState, report: Report, place: NamePlace): string {
  const id = playerLeft(state, report) ? "" : report.who;
  if (report.kind === "escort" && rivalName(state, id, foeTime(report)) === "")
    return translate(lang, place === "alone" ? "cut.side.ally" : "reports.someAlly");
  return rivalOrUnknown(lang, state, id, place, foeTime(report));
}

function withRival(lang: Lang, state: PlayerState, report: Report, text: string): string {
  const place = text.startsWith("{name}") ? "alone" : "inSentence";
  return text.replace("{name}", foeNamed(lang, state, report, place));
}

/** Le titre d'un rapport : ce qui s'est passé, et avec qui. */
export function reportTitle(lang: Lang, state: PlayerState, report: Report): string {
  // Un APEX lit les frappes et la chasse du grand prédateur sous leur nom de terre (ADR 0115).
  const t = (key: TextKey): string => translate(lang, landWordKey(onLand(state), key));
  const outcome = report.won ? "won" : "lost";
  switch (report.kind) {
    case "raid":
    case "defense":
    case "escort":
    case "spy":
      return withRival(lang, state, report, t(`reports.${report.kind}.${outcome}`));
    case "hunt":
      // Une chasse contre l'animal d'un événement : c'était le Léviathan.
      return t(
        report.who.startsWith("e:") ? `reports.beast.${outcome}` : `reports.hunt.${outcome}`,
      );
    case "leviathan":
      return t(`reports.leviathan.${outcome}`);
    case "harvest":
      return t("reports.harvest");
    case "famine":
      return t("reports.famine");
    case "turnback":
      // Le demi-tour du rival annoncé : cible changée, disparue ou protégée (ADR 0105).
      return withRival(lang, state, report, t(`reports.turnback.${report.reason ?? "away"}`));
  }
}

/**
 * Le nom d'en face, s'il en a un : le Léviathan (ses frappes et la chasse de son animal), sinon le
 * rival, sinon « Un rival » ; une proie, une récolte ou une famine n'ont pas de nom.
 */
export function nameOf(lang: Lang, state: PlayerState, report: Report): string | null {
  if (report.kind === "leviathan" || (report.kind === "hunt" && report.who.startsWith("e:"))) {
    return translate(lang, zoneEventKeys(state, "leviathan").name);
  }
  if (report.kind === "hunt" || report.kind === "harvest" || report.kind === "famine") return null;
  return foeNamed(lang, state, report, "alone");
}

export function foeOnlyText(lang: Lang, state: PlayerState, report: Report): string {
  const name = foeNamed(lang, state, report, "inSentence");
  return fillText(translate(lang, "reports.foeOnly"), { name });
}

/** Pourquoi le rival annoncé a fait demi-tour ; `null` pour tout autre rapport. */
export function turnbackWhy(lang: Lang, report: Report): string | null {
  if (report.kind !== "turnback") return null;
  return translate(lang, `reports.turnbackWhy.${report.reason ?? "away"}`);
}

export type BattleReport = Report & { readonly battle: Battle };

const FIGHTS: readonly Report["kind"][] = ["raid", "hunt", "defense", "leviathan", "escort"];

export function isFight(report: Report): boolean {
  return FIGHTS.includes(report.kind);
}

export function hasBattle(report: Report): report is BattleReport {
  return report.battle !== undefined;
}

export function ownReport(state: PlayerState, report: BattleReport): BattleReport | null {
  return (
    state.reports
      .filter(hasBattle)
      .filter((kept) => sameFight(kept, report))
      .at(-1) ?? null
  );
}

function sameFight(kept: BattleReport, read: BattleReport): boolean {
  const [a, b] = [kept.battle, read.battle];
  return (
    kept.kind === read.kind &&
    kept.who === read.who &&
    kept.at >= read.at &&
    a.attackerWon === b.attackerWon &&
    a.attacker.total === b.attacker.total &&
    a.defender.total === b.defender.total
  );
}
