/**
 * La porte d'entrée du jeu : reconnaître le joueur, choisir le chemin, répondre.
 *   POST …/etat       → l'état à jour du joueur (le crée à sa première visite)
 *   POST …/ordre      → applique un ordre { orderId, order }
 *   POST …/reprendre  → après connexion à un compte, y amène la partie anonyme { ancien }
 *   POST …/avis       → garde l'avis du joueur { rating, text, lang }
 *   POST …/musee      → les planches du Muséum du joueur
 *   POST …/fils       → les fils d'alliance du joueur : attaques et espionnages de son banc
 *   POST …/discussion → la discussion de son banc : lire, écrire { texte }, signaler { signaler }
 *   POST …/stats      → les statistiques du jeu, pour un gardien seulement
 *   POST …/supprimer  → supprime le compte du joueur et tout ce qui est à lui { confirm }
 * La fonction Supabase ne fait que brancher la base et traduire la réponse en HTTP.
 */
import { handleDelete, handleMuseum, handleResume } from "./account";
import { journalOf, readAccount } from "./db";
import type { AuthClient, DbClient } from "./db";
import { json, preflight, serverError, STATUS } from "./http";
import type { GameRequest, GameResponse } from "./http";
import { handleChat } from "./chat";
import { handleFeedback } from "./community";
import { playOrder, playState } from "./play";
import type { PlayDeps } from "./play";
import { createSupabaseRepositories } from "./repositories";
import { createCrowdCache, currentSeason } from "./season";
import type { CrowdCache, Season } from "./season";
import { handleStats } from "./stats";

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
}

interface Visit {
  readonly deps: GameDeps;
  readonly crowd: CrowdCache;
  readonly request: GameRequest;
  readonly playerId: string;
}

/** Le chemin demandé, s'il est l'un de ceux-là. */
function routeOf<T extends string>(path: string, routes: readonly T[]): T | undefined {
  return routes.find((route) => path.endsWith(`/${route}`));
}

/** Les chemins qui ne demandent pas de saison ouverte. */
async function outsideSeason(visit: Visit): Promise<GameResponse | undefined> {
  const { deps, request, playerId } = visit;
  const route = routeOf(request.path, ["reprendre", "supprimer", "musee", "stats"] as const);
  if (route === "reprendre") return handleResume(deps, playerId, await request.body());
  if (route === "supprimer") return handleDelete(deps, playerId, await request.body());
  if (route === "musee") return handleMuseum(deps, playerId);
  if (route === "stats") return handleStats(deps, playerId);
  return undefined;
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
    const { chat } = createSupabaseRepositories(visit.deps.db, season.id, visit.crowd.forget);
    const reply = await handleChat(chat, visit.playerId, body);
    return json(STATUS[reply.status], reply);
  } catch (error) {
    visit.deps.log(error);
    return serverError();
  }
}

/** Le jeu lui-même : l'état, les ordres, les avis. Une panne ici répond 500. */
async function play(visit: Visit, season: Season): Promise<GameResponse> {
  const { deps, request, playerId } = visit;
  const repos = createSupabaseRepositories(deps.db, season.id, visit.crowd.forget);
  const game: PlayDeps = {
    ...repos,
    db: deps.db,
    log: deps.log,
    waitUntil: deps.waitUntil,
    clock: deps.clock,
    newSeed: deps.newSeed,
    seasonId: season.id,
    seasonStart: season.start,
    worldSeed: season.seed,
    crowd: () => visit.crowd.read(season.id),
  };
  try {
    const route = routeOf(request.path, ["etat", "ordre", "avis"] as const);
    if (route === "etat") return await playState(game, playerId, await request.body());
    if (route === "ordre") return await playOrder(game, playerId, await request.body());
    if (route === "avis") {
      const reply = await handleFeedback(game, playerId, await request.body());
      return json(STATUS[reply.status], reply);
    }
    return json(404, { error: "path" });
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}

async function answer(visit: Visit): Promise<GameResponse> {
  const outside = await outsideSeason(visit);
  if (outside !== undefined) return outside;
  const season = await currentSeason(visit.deps.db, visit.deps.clock());
  if (season.status === "error") {
    visit.deps.log(season.error);
    return json(500, { error: "season" });
  }
  if (season.status === "closed") return json(403, { status: "closed" });
  const route = routeOf(visit.request.path, ["fils", "discussion"] as const);
  if (route === "fils") return readFeeds(visit, season.season);
  if (route === "discussion") return discuss(visit, season.season);
  return play(visit, season.season);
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
  return async (request) => {
    if (request.method === "OPTIONS") return preflight();
    if (request.method !== "POST") return json(405, { error: "method" });
    const token = request.authorization?.replace(/^Bearer /, "") ?? "";
    const account = readAccount(await deps.auth.getUser(token));
    if (account === null) return json(401, { error: "auth" });
    return answer({ deps, crowd, request, playerId: account.id });
  };
}
