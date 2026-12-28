/**
 * Dialogue avec le serveur : les appels du jeu et du compte. La session du joueur est tenue
 * par `session.ts`. Aucune bibliothèque : quelques appels HTTP suffisent.
 */
import { deserializeState, readCrowd, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  AbsenceReadSchema,
  FriendChestsReadSchema,
  FriendRaidsReadSchema,
  FriendRequestsReadSchema,
} from "@o27/data";
import type { Order, VisitInfo } from "@o27/data";
import type { Account } from "./accountLinks";
import { cutLate } from "./callTime";
import { createCommunity } from "./community";
import { heardFrom } from "./nameVeil";
import { forgetFriend, invitedIn, keptFriend } from "./friendLink";
import type { PlayedLink } from "./playedLink";
import { gesturesSent, noteGesture, pendingGestures } from "./gestures";
import type { LinkDeps } from "./link";
import { isLinkReturn } from "./linkAddress";
import type { LinkArrival, PageAddress } from "./linkAddress";
import type { Community } from "./community";
import { createKeptGames } from "./keptGames";
import type { KeptGames } from "./keptGames";
import { isGone } from "./passageRecord";
import { bringPreviousGame } from "./previousGame";
import { createSessionKeeper, dropStaleLink, isRecord } from "./session";
import type { SessionLocks, SessionStatus, SessionStorage, StorageWatch } from "./session";
import type { OrderReply } from "./orderQueue";
import type { Remote } from "./store";
import { readSanctionNotice, sendSanctionSeen } from "./sanction";
import { refuseNewerState } from "./tooOld";

export { bringsCode, isLinkReturn } from "./linkAddress";
export type { Account, LinkResult } from "./accountLinks";
export type { LinkArrival, PageAddress } from "./linkAddress";

export interface ApiDeps {
  /** Adresse du projet, sans barre finale. */
  readonly url: string;
  /** Clé publique du projet (elle n'ouvre rien sans le jeton du joueur). */
  readonly key: string;
  readonly fetch: typeof fetch;
  readonly storage: SessionStorage;
  /** Ce que l'appareil dit de lui à chaque visite, pour la mesure d'audience. */
  readonly visitInfo?: () => VisitInfo;
  /** Le verrou partagé des onglets, pour ne renouveler la session qu'un onglet à la fois. */
  readonly locks?: SessionLocks;
  readonly former: boolean;
  /** Prévient quand un autre onglet change le stockage (une session neuve, par exemple). */
  readonly watch?: StorageWatch;
  readonly onOtherPlayer?: () => void;
  readonly onDeadLink?: () => void;
  /** L'heure de l'appareil : un secret de lien a une durée de vie. */
  readonly now: () => number;
  /** L'adresse de la page au chargement : elle revient peut-être d'un lien reçu par e-mail. */
  readonly address?: PageAddress;
  readonly played?: Pick<PlayedLink, "set">;
}

export interface Api extends Remote {
  readonly account: Account;
  /** Avis, Muséum, statistiques, suppression du compte. */
  readonly community: Community;
  /** La session perdue, pour que le joueur choisisse lui-même quoi faire. */
  readonly session: SessionStatus;
  readonly kept: KeptGames;
  /** Ce qu'a donné le retour d'un lien par e-mail ; aucun appel ne part avant. */
  readonly link: Promise<LinkArrival>;
  /** « J'ai compris » sur la fenêtre d'une sanction (R-142d2). */
  readonly sanctionSeen: (id: number) => Promise<boolean>;
}

/** Un appel à la fonction du jeu, avec la session du joueur. */
type GameCall = (path: string, body: unknown) => Promise<Response>;

/**
 * Le retour d'un lien, au chargement de la page ; une panne est dite, jamais avalée.
 * L'échange ne sert qu'au retour d'un lien : son code se charge à la demande (règle F-15).
 */
function arrive(deps: ApiDeps, own: Pick<LinkDeps, "post" | "keep" | "take" | "ownEmail">) {
  const address = deps.address;
  if (address === undefined || !isLinkReturn(address)) {
    dropStaleLink(deps.storage, deps.now());
    return Promise.resolve<LinkArrival>("none");
  }
  const link = { ...own, storage: deps.storage, now: deps.now, locks: deps.locks };
  return import("./link")
    .then(({ openLink }) => openLink(link, address))
    .catch((): LinkArrival => "failed")
    .then((arrival) => {
      const isDead = arrival === "expired" || arrival === "notHere";
      if (!isDead || deps.onDeadLink === undefined || !isGone(deps.storage)) return arrival;
      deps.onDeadLink();
      return new Promise<LinkArrival>(() => undefined);
    });
}

/** Le compte : son code se charge à la première demande (règle F-15). */
function lazyAccount(load: () => Promise<Account>): Account {
  return {
    whoAmI: async () => (await load()).whoAmI(),
    linkEmail: async (email, returnTo) => (await load()).linkEmail(email, returnTo),
    recover: async (email, returnTo) => (await load()).recover(email, returnTo),
  };
}

function readState(payload: unknown): PlayerState {
  if (!isRecord(payload)) throw new Error("réponse illisible");
  refuseNewerState(payload.state);
  const state = deserializeState(JSON.stringify(payload.state));
  const crowd = isRecord(payload.state) ? payload.state.crowd : undefined;
  return crowd === undefined ? state : withCrowd(state, readCrowd(crowd));
}

function readVisit(
  payload: unknown,
  friend: string | null,
): Awaited<ReturnType<Remote["fetchState"]>> {
  const state = readState(payload);
  const visit: Record<string, unknown> = isRecord(payload) ? payload : {};
  const { absence, friendRaids, friendChests, friendRequests } = visit;
  const told = AbsenceReadSchema.safeParse(absence);
  return {
    state,
    absence: told.success ? told.data : null,
    sanction: readSanctionNotice(payload),
    friendRaids: friendRaids === null ? null : FriendRaidsReadSchema.parse(friendRaids),
    friendChests: friendChests === null ? null : FriendChestsReadSchema.parse(friendChests),
    friendRequests: friendRequests === null ? null : FriendRequestsReadSchema.parse(friendRequests),
    invited: invitedIn(visit, friend),
  };
}

function verdictIn(payload: unknown): Pick<OrderReply, "refused" | "code"> {
  const outcome = isRecord(payload) && isRecord(payload.outcome) ? payload.outcome : {};
  if (outcome.ok !== false) return { refused: false };
  return typeof outcome.error === "string"
    ? { refused: true, code: outcome.error }
    : { refused: true };
}

const tellRaiderSeen =
  (call: GameCall) =>
  (id: number): void => {
    const missed = (): void => {
      noteGesture("friendRaidedUnsent");
    };
    void call("amis", { compris: id }).then(({ ok }) => {
      if (!ok) missed();
    }, missed);
  };

function visitHeard(
  payload: unknown,
  friend: string | null,
  heard: Pick<ApiDeps, "storage" | "played">,
) {
  const visit = readVisit(payload, friend);
  if (friend !== null) {
    forgetFriend(heard.storage);
    if (isRecord(payload) && payload.created === false) heard.played?.set(friend);
  }
  return visit;
}

function visitBody({ visitInfo }: ApiDeps, friend: string | null, back: boolean): object {
  return {
    ...(visitInfo === undefined ? {} : { info: visitInfo() }),
    ...(friend === null ? {} : { ami: friend }),
    ...(back ? { retour: true } : {}),
  };
}

function createRequest(deps: ApiDeps) {
  return (
    method: "GET" | "POST" | "PUT",
    path: string,
    body: unknown,
    token: string | null,
  ): Promise<Response> =>
    deps.fetch(`${deps.url}${path}`, {
      method,
      signal: cutLate(setTimeout),
      headers: {
        apikey: deps.key,
        "Content-Type": "application/json",
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    });
}

export function createApi(deps: ApiDeps): Api {
  const request = createRequest(deps);
  const post = (path: string, body: unknown, token: string | null): Promise<Response> =>
    request("POST", path, body, token);

  // Tant que le retour d'un lien n'est pas réglé, aucun appel ne part : la session va
  // peut-être changer.
  const isAway = (): boolean => isGone(deps.storage);
  const keeper = createSessionKeeper({ ...deps, post, isAway });
  const kept = createKeptGames({ ...deps, post, held: keeper.held });
  const link = arrive(deps, {
    ...{ post, keep: kept.keep, take: keeper.take },
    ownEmail: async () => (await import("./accountLinks")).ownEmailOf(keeper, request),
  });
  const renew = keeper.renew;

  /** Appelle la fonction du jeu ; si le jeton est périmé, le renouvelle et réessaie une fois. */
  const call = async (path: string, body: unknown): Promise<Response> => {
    await link;
    const current = keeper.current() ?? (await renew());
    const first = await post(`/functions/v1/jeu/${path}`, body, current.access);
    if (first.status !== 401) return heardFrom(path, first);
    const renewed = await renew();
    return heardFrom(path, await post(`/functions/v1/jeu/${path}`, body, renewed.access));
  };

  const fetchState: Remote["fetchState"] = async (back = false) => {
    await link;
    keeper.current();
    await bringPreviousGame({ ...deps, post, call, keep: kept.keep });
    // Les gestes comptés depuis la visite d'avant partent avec elle ; une fois reçus, ils
    // quittent l'appareil.
    const gestures = pendingGestures(deps.storage);
    const counted = Object.keys(gestures).length > 0;
    const friend = keptFriend(deps.storage);
    const response = await call("etat", {
      ...visitBody(deps, friend, back),
      ...(counted ? { gestures } : {}),
    });
    if (!response.ok) throw new Error(`état : ${String(response.status)}`);
    if (counted) gesturesSent(deps.storage, gestures);
    return visitHeard(await response.json(), friend, deps);
  };

  const sendOrder: Remote["sendOrder"] = async (orderId: string, order: Order) => {
    const response = await call("ordre", { orderId, order });
    if (response.ok) {
      const payload: unknown = await response.json();
      return { state: readState(payload), ...verdictIn(payload) };
    }
    // Demande refusée pour de bon (mal formée, saison fermée) : inutile d'insister,
    // on reprend simplement l'état du serveur.
    if (response.status === 400 || response.status === 403) {
      return { state: (await fetchState()).state, refused: true };
    }
    throw new Error(`ordre : ${String(response.status)}`);
  };

  /** Un appel au service des comptes ; jeton périmé → renouvelé, puis un seul nouvel essai. */
  const authCall = async (
    method: "GET" | "PUT",
    path: string,
    body: unknown,
  ): Promise<Response> => {
    await link;
    const current = keeper.current() ?? (await renew());
    const first = await request(method, path, body, current.access);
    if (first.status !== 401 && first.status !== 403) return first;
    const renewed = await renew();
    return request(method, path, body, renewed.access);
  };

  const accountDeps = { post, authCall, storage: deps.storage, now: deps.now };
  const account = lazyAccount(async () =>
    (await import("./accountLinks")).createAccount(accountDeps),
  );

  const community = createCommunity(call, () => {
    const session = keeper.forget();
    if (session !== null) kept.drop({ session });
  });

  const sanctionSeen = (id: number): Promise<boolean> => sendSanctionSeen(call, id);
  const { status: session } = keeper;
  const raiderSeen = tellRaiderSeen(call);
  return {
    ...{ fetchState, sendOrder, raiderSeen, account, community },
    ...{ session, kept, link, sanctionSeen },
  };
}
