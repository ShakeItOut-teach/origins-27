import { DAY_MS, nameForm, nameProblem, tidyName } from "@o27/core";
import type { NameProblem } from "@o27/core";
import { NameRequestSchema, PLAYER_NAME, PLAYER_NAME_GESTURES } from "@o27/data";
import type { NameRequest, PlayerNameGesture } from "@o27/data";
import { NAME_REPORT_GESTURES } from "@o27/data/name-reports";
import type { NameReportGesture } from "@o27/data/name-reports";
import { dayOf } from "./community";
import { isCount, isRecord, mustCall, unreadable } from "./db";
import { FRIENDS_TIER } from "./friendChests";
import { currentTier } from "./friendsPage";
import type { FriendsPageDeps } from "./friendsPage";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { insulting } from "./nameInsults";
import { LOCKED, reportName } from "./nameReports";
import { noteGestures } from "./notes";
import type { NoteDeps } from "./notes";

type Decided = "done" | "taken" | "tooSoon" | "sanctioned" | "withdrawn";
type Chosen = Exclude<Decided, "withdrawn"> | NameProblem | "insult" | "locked";

interface ShownName {
  readonly name: string | null;
  readonly nextAt: number | null;
  readonly withdrawn?: true;
}

interface NameDeps extends NoteDeps, Pick<FriendsPageDeps, "clock" | "repo"> {
  readonly onRenamed: () => void;
}

interface Namer {
  readonly seasonId: number;
  readonly playerId: string;
  readonly tier: number;
}

const NOBODY: ShownName = { name: null, nextAt: null };

const DECIDED: ReadonlyMap<unknown, Decided> = new Map([
  ["fait", "done"],
  ["pris", "taken"],
  ["trop_tot", "tooSoon"],
  ["sanction", "sanctioned"],
  ["retire", "withdrawn"],
]);

const REFUSED: Readonly<Record<Exclude<Chosen, "done" | "locked">, PlayerNameGesture>> = {
  characters: PLAYER_NAME_GESTURES.shape,
  short: PLAYER_NAME_GESTURES.shape,
  long: PLAYER_NAME_GESTURES.shape,
  letters: PLAYER_NAME_GESTURES.shape,
  reserved: PLAYER_NAME_GESTURES.reserved,
  latin: PLAYER_NAME_GESTURES.latin,
  insult: PLAYER_NAME_GESTURES.insult,
  taken: PLAYER_NAME_GESTURES.taken,
  tooSoon: PLAYER_NAME_GESTURES.tooSoon,
  sanctioned: PLAYER_NAME_GESTURES.sanctioned,
};

function readShown(found: unknown, from: string, now: number): ShownName {
  if (found === null) return NOBODY;
  if (!isRecord(found)) throw unreadable(from);
  const { nom, choisi_le: chosenAt } = found;
  if (nom === null) return found.retire === true ? { ...NOBODY, withdrawn: true } : NOBODY;
  if (typeof nom !== "string" || !isCount(chosenAt)) throw unreadable(from);
  const nextAt = chosenAt + PLAYER_NAME.changeDays * DAY_MS;
  return { name: nom, nextAt: nextAt > now ? nextAt : null };
}

async function readName(deps: NameDeps, playerId: string): Promise<ShownName> {
  const found = await mustCall(deps.db, "lire_nom", { p_joueur: playerId });
  return readShown(found, "lire_nom", deps.clock());
}

async function choose(
  deps: NameDeps,
  { seasonId, playerId, tier }: Namer,
  typed: string,
): Promise<ShownName & { readonly chosen: Chosen }> {
  const note = (gesture: PlayerNameGesture | NameReportGesture): void => {
    noteGestures(deps, dayOf(deps.clock()), tier, { [gesture]: 1 });
  };
  const name = tidyName(typed);
  const problem = nameProblem(name) ?? (insulting(name) ? "insult" : null);
  if (problem !== null) {
    note(REFUSED[problem]);
    return { chosen: problem, ...(await readName(deps, playerId)) };
  }
  const from = "choisir_nom";
  const reply = await mustCall(deps.db, from, {
    p_saison: seasonId,
    p_joueur: playerId,
    p_nom: name,
    p_forme: nameForm(name),
    p_jours_changement: PLAYER_NAME.changeDays,
    p_jours_garde: PLAYER_NAME.keepDays,
    p_precedents: PLAYER_NAME.formerShown,
  });
  const chosen = isRecord(reply) ? DECIDED.get(reply.reponse) : undefined;
  if (!isRecord(reply) || chosen === undefined) throw unreadable(from);
  const { neuf: isNew, premier: isFirst } = reply;
  if (typeof isNew !== "boolean" || typeof isFirst !== "boolean") throw unreadable(from);
  const shown = readShown(reply, from, deps.clock());
  if (chosen === "withdrawn") {
    note(NAME_REPORT_GESTURES.refused);
    return { chosen: "insult", ...shown };
  }
  if (chosen !== "done") note(REFUSED[chosen]);
  else if (isNew) {
    deps.onRenamed();
    note(isFirst ? PLAYER_NAME_GESTURES.first : PLAYER_NAME_GESTURES.changed);
  }
  return { chosen, ...shown };
}

async function answer(deps: NameDeps, seasonId: number, playerId: string, request: NameRequest) {
  const isReport = "signaler" in request;
  if (!isReport && !("choisir" in request)) return readName(deps, playerId);
  const tier = await currentTier(deps, playerId);
  if (tier === null || tier < FRIENDS_TIER) {
    if (isReport) return LOCKED;
    return { chosen: "locked", ...(await readName(deps, playerId)) };
  }
  const player = { seasonId, playerId, tier };
  return isReport
    ? reportName(deps, player, request.signaler)
    : choose(deps, player, request.choisir);
}

export async function handleName(
  deps: NameDeps,
  seasonId: number,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const request = NameRequestSchema.safeParse(body);
  if (!request.success) return json(STATUS.invalid, { status: "invalid" });
  try {
    const reply = await answer(deps, seasonId, playerId, request.data);
    return json(STATUS.done, { status: "done", ...reply });
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}

export function namesPurge(): Readonly<Record<string, unknown>> {
  return {
    p_jours_visiteur: PLAYER_NAME.visitorDays,
    p_jours_precedents: PLAYER_NAME.formerDays,
    p_limite: PLAYER_NAME.purgeBatch,
  };
}
