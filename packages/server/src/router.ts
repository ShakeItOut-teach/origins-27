/**
 * La porte d'entrée du jeu : reconnaître le joueur, choisir le chemin, répondre.
 * La fonction Supabase ne fait que brancher la base et traduire la réponse en HTTP.
 */
import { SERVER_ROUTES } from "@o27/data";
import { RHYTHM_COUNT } from "@o27/data/rhythm";
import type { ServerRoute } from "@o27/data";
import { handleDelete, handleMuseum, handleResume } from "./account";
import { readApexTitle } from "./apexTitle";
import { archivesPurge } from "./archives";
import { journalOf, readAccount } from "./db";
import type { AuthClient, DbClient } from "./db";
import { json, preflight, serverError, STATUS } from "./http";
import type { GameRequest, GameResponse } from "./http";
import { handleChat } from "./chat";
import { questOfChat } from "./chatQuest";
import { addressFrom, markOf } from "./mark";
import type { Signer } from "./mark";
import { handleFeedback } from "./community";
import { friendsOf } from "./friends";
import { friendRequestsPurge } from "./friendRequests";
import { friendNewsPurge, handleFriends } from "./friendsPage";
import { handleReportedNames, nameReportsPurge } from "./nameReports";
import { handleName, namesPurge } from "./playerName";
import { playOrder, playPodium, playState, playTournament } from "./play";
import type { PlayDeps } from "./play";
import { handleMove } from "./move";
import type { MoveCrypto } from "./move";
import { handlePassage, handlePassageCode } from "./passage";
import type { PassageDeps } from "./passage";
import { handleMutationShares } from "./mutationShare";
import { handleNotifications } from "./notify";
import type { PushCrypto } from "./push";
import { createSupabaseRepositories } from "./repositories";
import type { SupabaseRepositories } from "./repositories";
import { takeToken } from "./rate";
import { asksRhythms, handleRhythms } from "./rhythm";
import { createCrowdCache, currentSeason } from "./season";
import { createPurge } from "./freeze";
import type { Purge } from "./freeze";
import type { CrowdCache, Season } from "./season";
import { handleStats } from "./stats";
import { handleCheat, reportsPurge } from "./cheat";
import { handleSanction } from "./sanction";
import { claimedPlayer } from "./token";
import { visitorsPurge } from "./visitors";

export interface GameDeps {
  readonly db: DbClient;
  readonly auth: AuthClient;
  /** L'heure du serveur. */
  readonly clock: () => number;
  /** La graine d'un nouveau joueur. */
  readonly newSeed: () => number;
  /** Le journal du serveur. */
  readonly log: (error: unknown) => void;
  /** Garde en vie un travail lancé après la réponse (`EdgeRuntime.waitUntil`). */
  readonly waitUntil: (work: Promise<unknown>) => void;
  /** La clé secrète de la marque de l'adresse (`mark.ts`) ; sans elle, aucune marque n'est faite. */
  readonly markKey?: string | undefined;
  /** Le calcul de la marque, fourni par la plateforme (`crypto.subtle`). */
  readonly signer?: Signer | undefined;
  /** Le calcul des notifications (`crypto.subtle`, ADR 0083) ; sans lui, aucune clé n'est donnée. */
  readonly push?: PushCrypto | undefined;
  /** Le calcul du déménagement (`crypto.subtle`, ADR 0132) ; sans lui, aucun déménagement. */
  readonly move?: MoveCrypto | undefined;
  readonly passage?: PassageDeps["passage"];
}

interface Visit {
  readonly deps: GameDeps;
  readonly crowd: CrowdCache;
  /** L'effacement des parties figées des saisons finies depuis plus de 30 jours. */
  readonly purge: Purge;
  readonly request: GameRequest;
  readonly playerId: string;
  readonly access: string;
  /** Un compte de visiteur, sans e-mail. */
  readonly anonymous: boolean;
}

type Handler = (visit: Visit) => Promise<GameResponse>;

/** Le chemin demandé, s'il est l'un de ceux du jeu. */
function routeOf(path: string): ServerRoute | undefined {
  return SERVER_ROUTES.find((route) => path.endsWith(`/${route}`));
}

/** Un chemin qui ne s'ouvre que pendant une saison. */
function inSeason(run: (visit: Visit, season: Season) => Promise<GameResponse>): Handler {
  return async (visit) => {
    const season = await currentSeason(visit.deps.db, visit.deps.clock());
    if (season.status === "error") {
      visit.deps.log(season.error);
      return json(500, { error: "season" });
    }
    if (season.status === "closed") return json(403, { status: "closed" });
    return run(visit, season.season);
  };
}

async function readFeeds(visit: Visit, season: Season): Promise<GameResponse> {
  const { data, error } = await visit.deps.db.rpc("lire_fils", {
    p_joueur: visit.playerId,
    p_saison: season.id,
    p_maintenant: visit.deps.clock(),
  });
  if (error !== null) {
    visit.deps.log(error);
    return serverError();
  }
  return json(200, data ?? { attacks: [], spies: [] });
}

async function discuss(visit: Visit, season: Season): Promise<GameResponse> {
  const body = await visit.request.body();
  try {
    const game = gameOf(visit, season);
    const reply = await handleChat(
      game.chat,
      visit.playerId,
      body,
      questOfChat(game, visit.playerId),
    );
    return json(STATUS[reply.status], reply);
  } catch (error) {
    visit.deps.log(error);
    return serverError();
  }
}

async function showName(visit: Visit, season: Season): Promise<GameResponse> {
  const { deps, playerId, crowd } = visit;
  const { repo } = createSupabaseRepositories(deps.db, season.id, playerId, crowd.forget);
  const named = { ...deps, repo, onRenamed: crowd.forget };
  return handleName(named, season.id, playerId, await visit.request.body());
}

async function showFriends(visit: Visit, season: Season): Promise<GameResponse> {
  const { deps, playerId } = visit;
  const { repo } = createSupabaseRepositories(deps.db, season.id, playerId, visit.crowd.forget);
  return handleFriends({ ...deps, repo }, season.id, playerId, await visit.request.body());
}

function gameOf(visit: Visit, season: Season): PlayDeps & Pick<SupabaseRepositories, "chat"> {
  const { deps } = visit;
  return {
    ...createSupabaseRepositories(deps.db, season.id, visit.playerId, visit.crowd.forget),
    friends: friendsOf(deps.db, season.id, visit.playerId),
    db: deps.db,
    log: deps.log,
    waitUntil: deps.waitUntil,
    clock: deps.clock,
    newSeed: deps.newSeed,
    seasonId: season.id,
    seasonStart: season.start,
    worldSeed: season.seed,
    crowd: (must) => visit.crowd.read(season.id, visit.playerId, must),
    crowdOfWorld: (world) => visit.crowd.tryWorld(season.id, world),
    apexTitle: (playerId) => readApexTitle(deps, season.start, playerId),
  };
}

/** Le jeu lui-même : l'état, les ordres, les avis. Une panne ici répond 500. */
function playing(run: (game: PlayDeps, visit: Visit) => Promise<GameResponse>): Handler {
  return inSeason(async (visit, season) => {
    try {
      return await run(gameOf(visit, season), visit);
    } catch (error) {
      visit.deps.log(error);
      return serverError();
    }
  });
}

function purgeLater(visit: Visit): void {
  const args = visit.purge.due();
  if (args === null) return;
  const { deps } = visit;
  const report = (result: { readonly error: unknown }): void => {
    if (result.error !== null) deps.log(result.error);
  };
  const fail = (error: unknown): void => {
    deps.log(error);
  };
  deps.waitUntil(
    Promise.resolve()
      .then(() => deps.db.rpc("effacer_saisons_finies", args))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_signalements", reportsPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_sanctions", reportsPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_nouvelles_ami", friendNewsPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_demandes_ami", friendRequestsPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_noms", namesPurge()))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_signalements_nom", nameReportsPurge()))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_visiteurs", visitorsPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("purger_archives", archivesPurge(deps.clock())))
      .then(report, fail)
      .then(() => deps.db.rpc("compter_rythmes", RHYTHM_COUNT))
      .then(report, fail),
  );
}

/**
 * La marque de l'adresse de la visite ; `null` sans adresse valable, sans clé, ou si le calcul
 * échoue (journalisé) : une marque manquée ne coûte jamais la visite.
 */
async function visitMark(visit: Visit): Promise<string | null> {
  const address = addressFrom(visit.request.address ?? null);
  const { markKey, signer } = visit.deps;
  if (address === null || markKey === undefined || signer === undefined) return null;
  try {
    return await markOf(signer, markKey, address);
  } catch (error) {
    visit.deps.log(error);
    return null;
  }
}

/** Chaque chemin du jeu, et ce qu'il fait. Ses clés sont celles des limites de débit. */
const HANDLERS: Readonly<Record<ServerRoute, Handler>> = {
  reprendre: async (v) =>
    handleResume(v.deps, { id: v.playerId, anonymous: v.anonymous }, await v.request.body()),
  supprimer: async (v) =>
    handleDelete({ ...v.deps, onDeleted: v.crowd.forget }, v.playerId, await v.request.body()),
  demenagement: async (v) =>
    handleMove(v.deps, { playerId: v.playerId, access: v.access }, await v.request.body()),
  passage: async (v) =>
    handlePassage(v.deps, { playerId: v.playerId, access: v.access }, await v.request.body()),
  "passage-code": async (v) =>
    handlePassageCode(v.deps, { playerId: v.playerId, access: v.access }, await v.request.body()),
  musee: (v) => handleMuseum(v.deps, v.playerId),
  mutations: inSeason((v, season) => handleMutationShares(v.deps, season.id)),
  notifications: async (v) => handleNotifications(v.deps, v.playerId, await v.request.body()),
  stats: async (v) =>
    asksRhythms(await v.request.body())
      ? handleRhythms(v.deps, v.playerId)
      : handleStats(v.deps, v.playerId),
  triche: async (v) => handleCheat(v.deps, v.playerId, await v.request.body()),
  sanction: async (v) => handleSanction(v.deps, v.playerId, await v.request.body()),
  fils: inSeason(readFeeds),
  discussion: inSeason(discuss),
  amis: inSeason(showFriends),
  nom: inSeason(showName),
  noms: async (v) =>
    handleReportedNames(
      { ...v.deps, onWithdrawn: v.crowd.forget },
      v.playerId,
      await v.request.body(),
    ),
  etat: playing(async (game, v) => {
    const reply = await playState(game, v.playerId, await v.request.body(), await visitMark(v));
    // Une visite lance aussi, après la réponse, l'effacement des saisons finies s'il est dû.
    purgeLater(v);
    return reply;
  }),
  ordre: playing(async (game, v) => playOrder(game, v.playerId, await v.request.body())),
  podium: playing(async (game, v) => playPodium(game, v.playerId)),
  tournoi: playing(async (game, v) => playTournament(game, v.playerId)),
  avis: playing(async (game, v) => {
    const reply = await handleFeedback(game, v.playerId, await v.request.body());
    return json(STATUS[reply.status], reply);
  }),
};

function noSession(): GameResponse {
  return json(401, { error: "auth" });
}

type Door = Pick<Visit, "deps" | "crowd" | "purge" | "request">;

async function answer(door: Door): Promise<GameResponse> {
  const { deps, request } = door;
  const access = request.authorization?.replace(/^Bearer /, "") ?? "";
  const claimed = claimedPlayer(access);
  if (claimed === null) return noSession();
  const route = routeOf(request.path);
  if (route === undefined) return json(404, { error: "path" });
  const token = await takeToken(deps.db, claimed, route, deps.clock());
  if (token.kind === "failed") {
    deps.log(token.error);
    return serverError();
  }
  if (token.kind === "tooMany") return json(STATUS.tooMany, { status: "tooMany" });
  if (token.kind === "unknownPlayer") return noSession();
  const reading = readAccount(await deps.auth.getUser(access));
  if (reading.kind === "failed") {
    deps.log(reading.error);
    return serverError();
  }
  if (reading.kind === "refused" || reading.account.id !== claimed) return noSession();
  const { account } = reading;
  return HANDLERS[route]({
    ...door,
    playerId: account.id,
    access,
    anonymous: account.anonymous,
  });
}

/**
 * La porte d'entrée, créée une fois par instance du serveur : la foule de la saison y est
 * gardée en mémoire d'une requête à l'autre.
 */
export function createGame(given: GameDeps): (request: GameRequest) => Promise<GameResponse> {
  const deps: GameDeps = {
    ...given,
    log: (error) => {
      given.log(journalOf(error));
    },
  };
  const crowd = createCrowdCache(deps.db, deps.clock, deps.log);
  const purge = createPurge(deps.clock);
  return async (request) => {
    if (request.method === "OPTIONS") return preflight();
    if (request.method !== "POST") return json(405, { error: "method" });
    return answer({ deps, crowd, purge, request });
  };
}
