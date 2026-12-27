import {
  HiddenNameSchema,
  NAME_REPORTS,
  NameJudgeRequestSchema,
  ReportedNamesSchema,
} from "@o27/data/name-reports";
import type {
  HiddenName,
  NameDecision,
  NameJudgeRequest,
  NameReportAnswer,
} from "@o27/data/name-reports";
import { PLAYER_NAME, PLAYER_NAME_GESTURES } from "@o27/data";
import type { PlayerNameGesture } from "@o27/data";
import { dayOf } from "./community";
import { isRecord, mustCall, unreadable } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { noteGestures } from "./notes";
import type { NoteDeps } from "./notes";

interface ReportDeps extends NoteDeps {
  readonly clock: () => number;
}

interface JudgeDeps extends ReportDeps {
  readonly onWithdrawn: () => void;
}

interface Reporter {
  readonly seasonId: number;
  readonly playerId: string;
  readonly tier: number;
}

interface NameReport {
  readonly reported: NameReportAnswer;
  readonly species: string | null;
}

const GUARDIAN_TIER = 0;
const REPORTED: ReadonlyMap<unknown, NameReportAnswer> = new Map([
  ["fait", "done"],
  ["parti", "gone"],
  ["trop", "limit"],
]);
const DECIDED: ReadonlyMap<unknown, NameDecision> = new Map([
  ["fait", "done"],
  ["parti", "gone"],
  ["sien", "own"],
  ["deja_garde", "kept"],
  ["deja_retire", "withdrawn"],
]);

export const LOCKED: NameReport = { reported: "locked", species: null };

export async function reportName(
  deps: ReportDeps,
  { seasonId, playerId, tier }: Reporter,
  seen: { readonly place: number; readonly nom: string },
): Promise<NameReport> {
  const from = "signaler_nom";
  const reply = await mustCall(deps.db, from, {
    p_saison: seasonId,
    p_joueur: playerId,
    p_place: seen.place,
    p_nom: seen.nom,
    p_max: NAME_REPORTS.perWindow,
    p_heures: NAME_REPORTS.windowHours,
    p_jours: NAME_REPORTS.keepDays,
  });
  const reported = isRecord(reply) ? REPORTED.get(reply.reponse) : undefined;
  if (!isRecord(reply) || reported === undefined || typeof reply.neuf !== "boolean") {
    throw unreadable(from);
  }
  const species = typeof reply.espece === "string" && reply.espece !== "" ? reply.espece : null;
  if (reported === "done" && species === null) throw unreadable(from);
  if (reply.neuf) {
    noteGestures(deps, dayOf(deps.clock()), tier, { [PLAYER_NAME_GESTURES.reported]: 1 });
  }
  return { reported, species };
}

export async function hiddenNames(
  deps: Pick<ReportDeps, "db" | "log">,
  playerId: string,
): Promise<readonly HiddenName[] | null> {
  const from = "noms_caches";
  try {
    const found = await mustCall(deps.db, from, {
      p_joueur: playerId,
      p_limite: NAME_REPORTS.hiddenMax,
    });
    if (!Array.isArray(found)) throw unreadable(from);
    return found.map((row: unknown) => {
      const read = HiddenNameSchema.safeParse(row);
      if (!read.success) throw unreadable(from);
      return read.data;
    });
  } catch (error) {
    deps.log(error);
    return null;
  }
}

async function decide(
  deps: JudgeDeps,
  playerId: string,
  request: NameJudgeRequest,
): Promise<NameDecision | "notGuardian" | undefined> {
  let from: string;
  let args: Readonly<Record<string, unknown>>;
  let gesture: PlayerNameGesture;
  if ("garder" in request) {
    from = "garder_nom";
    args = { p_joueur: playerId, p_signalement: request.garder };
    gesture = PLAYER_NAME_GESTURES.kept;
  } else if ("retirer" in request) {
    from = "retirer_nom";
    args = {
      p_joueur: playerId,
      p_signalement: request.retirer,
      p_jours: NAME_REPORTS.keepDays,
    };
    gesture = PLAYER_NAME_GESTURES.withdrawn;
  } else {
    return undefined;
  }
  const reply = await mustCall(deps.db, from, args);
  if (reply === null) return "notGuardian";
  const decided = DECIDED.get(reply);
  if (decided === undefined) throw unreadable(from);
  if (decided === "done") {
    if (from === "retirer_nom") deps.onWithdrawn();
    noteGestures(deps, dayOf(deps.clock()), GUARDIAN_TIER, { [gesture]: 1 });
  }
  return decided;
}

const notGuardian = (): GameResponse => json(403, { error: "gardien" });

export async function handleReportedNames(
  deps: JudgeDeps,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const request = NameJudgeRequestSchema.safeParse(body ?? {});
  if (!request.success) return json(STATUS.invalid, { status: "invalid" });
  try {
    const decided = await decide(deps, playerId, request.data);
    if (decided === "notGuardian") return notGuardian();
    const from = "lire_noms_signales";
    const names = await mustCall(deps.db, from, {
      p_joueur: playerId,
      p_limite: NAME_REPORTS.shown,
      p_precedents: PLAYER_NAME.formerShown,
    });
    if (names === null) return notGuardian();
    const view = ReportedNamesSchema.safeParse({ names, decided });
    if (!view.success) throw unreadable(from);
    return json(STATUS.done, view.data);
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}

export function nameReportsPurge(): Readonly<Record<string, unknown>> {
  return { p_jours: NAME_REPORTS.keepDays, p_limite: NAME_REPORTS.purgeBatch };
}
