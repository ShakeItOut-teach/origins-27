/**
 * Autour du compte, hors de la saison : reprendre une partie anonyme après connexion, supprimer
 * son compte, lire ses planches du Muséum. Chaque réponse est déjà celle que voit le joueur.
 */
import { FRIENDS } from "@o27/data";
import { isRecord, mustCall, readAccount } from "./db";
import type { Account, AuthClient, DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";

export interface AccountDeps {
  readonly db: DbClient;
  readonly auth: AuthClient;
  readonly log: (error: unknown) => void;
}

const harvestsOf = (row: unknown): unknown => {
  const state = isRecord(row) ? row.etat : null;
  return isRecord(state) && isRecord(state.counters) ? state.counters.harvests : null;
};

async function outlivesSeason({ db }: AccountDeps, playerId: string): Promise<boolean> {
  const plates = await mustCall(db, "lire_planches", { p_joueur: playerId });
  if (Array.isArray(plates) && plates.length > 0) return true;
  const name = await mustCall(db, "lire_nom", { p_joueur: playerId });
  return isRecord(name) && typeof name.nom === "string";
}

async function gameStays(
  deps: AccountDeps,
  playerId: string,
  heir: string | null,
): Promise<GameResponse> {
  const rows = deps.db.from("etats_joueur").select("etat").eq("joueur", playerId);
  const { data: row, error } = await rows.maybeSingle();
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (row !== null && harvestsOf(row) !== 0) return json(200, { moved: false, kept: true });
  try {
    const kept = await outlivesSeason(deps, playerId);
    if (!kept && heir !== null) {
      await mustCall(deps.db, "porter_avis", { p_de: playerId, p_vers: heir });
    }
    return json(200, { moved: false, kept });
  } catch (failure) {
    deps.log(failure);
    return serverError();
  }
}

/**
 * Après connexion à un compte, y amène la partie anonyme `{ ancien }`. Seule la partie d'un
 * compte anonyme, prouvée par son propre jeton, peut être déplacée, et seulement vers un compte
 * lié à un e-mail : un compte de visiteur ne reçoit jamais la partie d'un autre.
 */
export async function handleResume(
  deps: AccountDeps,
  account: Account,
  body: unknown,
): Promise<GameResponse> {
  const playerId = account.id;
  const oldToken = isRecord(body) && "ancien" in body ? String(body.ancien) : "";
  const reading = readAccount(await deps.auth.getUser(oldToken));
  if (reading.kind === "failed") {
    deps.log(reading.error);
    return serverError();
  }
  if (reading.kind === "refused") return json(400, { error: "ancien" });
  const previous = reading.account;
  if (previous.id === playerId) return json(200, { moved: false, kept: false });
  if (!previous.anonymous || account.anonymous) return gameStays(deps, previous.id, null);
  const { data, error } = await deps.db.rpc("reprendre_partie", {
    p_de: previous.id,
    p_vers: playerId,
    p_amis: FRIENDS.maxFriends,
    p_payes: FRIENDS.paidPerSeason,
    p_coffres: FRIENDS.chestsPerFriend,
    p_bonus: FRIENDS.bonusChests,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (data === true) return json(200, { moved: true, kept: false });
  return gameStays(deps, previous.id, playerId);
}

export async function handleDelete(
  deps: AccountDeps & { readonly onDeleted: () => void },
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  if (!isRecord(body) || body.confirm !== true) return json(400, { error: "confirm" });
  const { error } = await deps.auth.deleteUser(playerId);
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  deps.onDeleted();
  return json(200, { deleted: true });
}

/** Les planches du Muséum du joueur. */
export async function handleMuseum(deps: AccountDeps, playerId: string): Promise<GameResponse> {
  const { data, error } = await deps.db.rpc("lire_planches", { p_joueur: playerId });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  return json(200, { plates: data ?? [] });
}
