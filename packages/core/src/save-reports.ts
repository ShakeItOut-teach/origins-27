/**
 * Les rapports dans la sauvegarde. Depuis la version 25 de l'état, un rapport de demi-tour dit
 * pourquoi le rival annoncé n'est pas venu (ADR 0105) ; aucun autre rapport ne porte de raison.
 * Depuis la version 31, un espionnage est un rapport, et un espionnage réussi dit ce que la sonde
 * a vu (ADR 0146). Une forme inattendue est refusée (règle B-20).
 */
import { HERO_IDS, REPORT_KINDS, TURNBACK_REASONS } from "@o27/data";
import { readBattle, writeBattle } from "./save-battle";
import { readSpySeen, writeSpySeen } from "./save-spy";
import type { HeroTraining, Report } from "./types";

/** Un lieu, une proie, un rival ou un événement : ce que peut nommer un rapport ou une sortie. */
export const PLACE_ID =
  /^((h:|r:)?-?\d{1,6}:-?\d{1,6}|o:\d{1,4}|[dpe]:-?\d{1,4}:-?\d{1,4}:\d{1,9}|v:-?\d{1,4}:-?\d{1,4}:\d{1,9}:\d)$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function writeReports(reports: readonly Report[]): readonly Record<string, unknown>[] {
  return reports.map((report) => ({
    at: report.at,
    kind: report.kind,
    won: report.won,
    who: report.who,
    sugar: report.sugar,
    bricks: report.bricks,
    proteins: report.proteins,
    lost: report.lost,
    troops: report.troops,
    ...(report.reason === undefined ? {} : { reason: report.reason }),
    ...(report.battle === undefined ? {} : { battle: writeBattle(report.battle) }),
    ...(report.spy === undefined ? {} : { spy: writeSpySeen(report.spy) }),
    ...writeTraining(report.trained),
  }));
}

/** La raison d'un demi-tour : obligatoire pour lui, interdite aux autres rapports. */
function withReason(report: Report, raw: unknown): Report {
  if (report.kind !== "turnback") {
    if (raw !== undefined) throw new TypeError("sauvegarde invalide : rapport");
    return report;
  }
  const reason = TURNBACK_REASONS.find((id) => id === raw);
  if (reason === undefined) throw new TypeError("sauvegarde invalide : rapport");
  return { ...report, reason };
}

/** Ce que la sonde a vu : seulement dans un espionnage réussi, qui le dit toujours. */
function withSpy(report: Report, raw: unknown): Report {
  const spied = report.kind === "spy" && report.won;
  if (spied !== (raw !== undefined)) throw new TypeError("sauvegarde invalide : rapport");
  return raw === undefined ? report : { ...report, spy: readSpySeen(raw) };
}

function writeTraining(trained: HeroTraining | undefined): { trained?: HeroTraining } {
  if (trained === undefined) return {};
  const { hero, experience, level, from } = trained;
  return { trained: { hero, experience, level, ...(from === undefined ? {} : { from }) } };
}

function withTraining(report: Report, raw: unknown): Report {
  if (raw === undefined) return report;
  if (!isRecord(raw)) throw new TypeError("sauvegarde invalide : rapport");
  const hero = HERO_IDS.find((id) => id === raw.hero);
  const { experience, level } = raw;
  if (hero === undefined || !isCount(experience) || !isCount(level) || level < 1) {
    throw new TypeError("sauvegarde invalide : rapport");
  }
  const { from } = raw;
  if (from === undefined) return { ...report, trained: { hero, experience, level } };
  if (!isCount(from) || from < 1 || from > level) {
    throw new TypeError("sauvegarde invalide : rapport");
  }
  return { ...report, trained: { hero, experience, level, from } };
}

function readReport(entry: unknown): Report {
  if (!isRecord(entry)) throw new TypeError("sauvegarde invalide : rapport");
  const kind = REPORT_KINDS.find((id) => id === entry.kind);
  const { at, won, who, sugar, bricks, proteins, lost, troops } = entry;
  if (
    kind === undefined ||
    !isCount(at) ||
    typeof won !== "boolean" ||
    typeof who !== "string" ||
    (who !== "" && !PLACE_ID.test(who)) ||
    !isCount(sugar) ||
    !isCount(bricks) ||
    !isCount(proteins) ||
    !isCount(lost) ||
    !isCount(troops)
  ) {
    throw new TypeError("sauvegarde invalide : rapport");
  }
  const told = withSpy(
    withReason({ at, kind, won, who, sugar, bricks, proteins, lost, troops }, entry.reason),
    entry.spy,
  );
  const report = withTraining(told, entry.trained);
  return entry.battle === undefined ? report : { ...report, battle: readBattle(entry.battle) };
}

export function readReports(value: unknown): Report[] {
  if (!Array.isArray(value)) throw new TypeError("sauvegarde invalide : rapports");
  return value.map(readReport);
}
