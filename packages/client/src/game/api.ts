/**
 * Dialogue avec le serveur : les appels du jeu et du compte. La session du joueur est tenue
 * par `session.ts`. Aucune bibliothèque : quelques appels HTTP suffisent.
 */
import { deserializeState, readCrowd, withCrowd } from "@o27/core";
import type { AbsenceSummary, PlayerState } from "@o27/core";
import type { Order, VisitInfo } from "@o27/data";
import { createCommunity } from "./community";
import type { LinkChallenge, LinkRequest } from "./link";
import type { LinkArrival, PageAddress } from "./linkAddress";
import type { Community } from "./community";
import { PREVIOUS_KEY, createSessionKeeper, isRecord, loadSession, readSession } from "./session";
import type {
  Post,
  SessionKeeper,
  SessionLocks,
  SessionStatus,
  SessionStorage,
  StorageWatch,
} from "./session";
import type { Remote } from "./store";

export { bringsCode, isLinkReturn } from "./linkAddress";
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
  /** Prévient quand un autre onglet change le stockage (une session neuve, par exemple). */
  readonly watch?: StorageWatch;
  /** L'heure de l'appareil : un secret de lien a une durée de vie. */
  readonly now: () => number;
  /** L'adresse de la page au chargement : elle revient peut-être d'un lien reçu par e-mail. */
  readonly address?: PageAddress;
}

/** Résultat d'une demande de lien : envoyé, adresse refusée, trop de demandes, ou panne. */
export type LinkResult = "sent" | "invalid" | "tooMany" | "failed";

export interface Account {
  /** L'e-mail auquel la partie est liée, ou `null` si elle n'est liée à rien. */
  readonly whoAmI: () => Promise<string | null>;
  /**
   * Envoie un lien par e-mail. Si l'adresse est nouvelle, le lien y attache la partie en
   * cours ; si elle a déjà une partie, le lien ouvre cette partie-là sur cet appareil.
   */
  readonly linkEmail: (email: string, returnTo: string) => Promise<LinkResult>;
  /** Session perdue : envoie le lien qui rouvre la partie liée à cette adresse, sans jeton. */
  readonly recover: (email: string, returnTo: string) => Promise<LinkResult>;
}

export interface Api extends Remote {
  readonly account: Account;
  /** Avis, Muséum, statistiques, suppression du compte. */
  readonly community: Community;
  /** La session perdue, pour que le joueur choisisse lui-même quoi faire. */
  readonly session: SessionStatus;
  /** Ce qu'a donné le retour d'un lien par e-mail ; aucun appel ne part avant. */
  readonly link: Promise<LinkArrival>;
}

function errorCode(payload: unknown): string {
  if (!isRecord(payload)) return "";
  const code = payload.error_code ?? payload.code;
  return typeof code === "string" ? code : "";
}

/** Envoie un lien qui ouvre sur cet appareil la partie déjà liée à cette adresse. */
async function sendOpenLink(
  post: Post,
  email: string,
  returnTo: string,
  proof: LinkChallenge,
): Promise<LinkResult> {
  const back = `redirect_to=${encodeURIComponent(returnTo)}`;
  const open = await post(`/auth/v1/otp?${back}`, { email, create_user: false, ...proof }, null);
  if (open.ok) return "sent";
  return open.status === 429 ? "tooMany" : "failed";
}

/** Un appel à la fonction du jeu, avec la session du joueur. */
type GameCall = (path: string, body: unknown) => Promise<Response>;

interface Transfer {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly call: GameCall;
  /** Lève `SessionLostError` tant que la session est perdue. */
  readonly keeper: Pick<SessionKeeper, "current">;
}

/**
 * Après une connexion par lien : demande au serveur d'amener la partie anonyme d'avant sur
 * le compte. Sans effet s'il n'y a rien à amener. Une panne laisse tout en place pour
 * réessayer au prochain appel.
 */
async function bringPreviousGame({ storage, post, call, keeper }: Transfer): Promise<void> {
  // Session perdue : rien ne part tant que le joueur n'a pas choisi.
  keeper.current();
  const previous = loadSession(storage, PREVIOUS_KEY);
  if (previous === null) return;

  const renewed = await post(
    "/auth/v1/token?grant_type=refresh_token",
    { refresh_token: previous.refresh },
    null,
  );
  if (renewed.status === 400 || renewed.status === 401) {
    // L'ancienne session n'existe plus : plus rien à amener.
    storage.setItem(PREVIOUS_KEY, "");
    return;
  }
  const fresh = renewed.ok ? readSession(await renewed.json()) : null;
  if (fresh === null) throw new Error("ancienne session indisponible");
  storage.setItem(PREVIOUS_KEY, JSON.stringify(fresh));

  const moved = await call("reprendre", { ancien: fresh.access });
  if (!moved.ok && moved.status !== 400) throw new Error("transfert indisponible");
  storage.setItem(PREVIOUS_KEY, "");
}

/** Un appel au service des comptes, avec la session du joueur. */
type AuthCall = (method: "GET" | "PUT", path: string, body: unknown) => Promise<Response>;

/**
 * Le compte du joueur : à quoi la partie est liée, et les liens par e-mail. Chaque demande de
 * lien porte l'empreinte du secret gardé sur cet appareil (`challenge`) : le lien ne
 * s'ouvrira qu'ici.
 */
function createAccount(
  post: Post,
  authCall: AuthCall,
  challenge: (request: LinkRequest) => Promise<LinkChallenge>,
): Account {
  return {
    whoAmI: async () => readEmail(await authCall("GET", "/auth/v1/user", null)),
    async linkEmail(email, returnTo) {
      const back = `redirect_to=${encodeURIComponent(returnTo)}`;
      const proof = await challenge({ purpose: "link", email });
      const attach = await authCall("PUT", `/auth/v1/user?${back}`, { email, ...proof });
      if (attach.ok) return "sent";
      if (attach.status === 429) return "tooMany";
      const code = errorCode(await attach.json().catch(() => null));
      if (code === "email_address_invalid" || code === "validation_failed") return "invalid";
      if (code !== "email_exists") return "failed";

      // Cette adresse a déjà une partie : on envoie un lien pour l'ouvrir ici.
      const open = await challenge({ purpose: "recover", email });
      return sendOpenLink(post, email, returnTo, open);
    },
    recover: async (email, returnTo) =>
      sendOpenLink(post, email, returnTo, await challenge({ purpose: "recover", email })),
  };
}

/** L'e-mail confirmé d'une réponse de `GET /auth/v1/user`, ou `null`. */
async function readEmail(response: Response): Promise<string | null> {
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (!isRecord(payload)) return null;
  return typeof payload.email === "string" && payload.email !== "" ? payload.email : null;
}

type Request = (method: "GET", path: string, body: null, token: string) => Promise<Response>;

/**
 * L'e-mail du compte de cet appareil, lu avec la session déjà rangée ici (renouvelée si son
 * jeton a expiré). Sans session sur l'appareil, rien n'est lu : aucun compte n'est créé.
 */
async function ownEmailOf(keeper: SessionKeeper, request: Request): Promise<string | null> {
  const current = keeper.current();
  if (current === null) return null;
  const first = await request("GET", "/auth/v1/user", null, current.access);
  if (first.status !== 401 && first.status !== 403) return readEmail(first);
  return readEmail(await request("GET", "/auth/v1/user", null, (await keeper.renew()).access));
}

/**
 * Le retour d'un lien, au chargement de la page ; une panne est dite, jamais avalée.
 * L'échange ne sert qu'au retour d'un lien : son code se charge à la demande (règle F-15).
 */
function arrive(deps: ApiDeps, post: Post, ownEmail: () => Promise<string | null>) {
  const address = deps.address;
  if (address === undefined) return Promise.resolve<LinkArrival>("none");
  const link = { storage: deps.storage, post, now: deps.now, ownEmail };
  return import("./link")
    .then(({ openLink }) => openLink(link, address))
    .catch((): LinkArrival => "failed");
}

/** Avant une demande de lien : le secret de l'appareil, chargé à la demande lui aussi. */
async function challengeFor(deps: ApiDeps, request: LinkRequest): Promise<LinkChallenge> {
  const { askLink } = await import("./link");
  return askLink(deps.storage, deps.now(), request);
}

export function createApi(deps: ApiDeps): Api {
  const request = (
    method: "GET" | "POST" | "PUT",
    path: string,
    body: unknown,
    token: string | null,
  ): Promise<Response> =>
    deps.fetch(`${deps.url}${path}`, {
      method,
      headers: {
        apikey: deps.key,
        "Content-Type": "application/json",
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    });

  const post = (path: string, body: unknown, token: string | null): Promise<Response> =>
    request("POST", path, body, token);

  // Tant que le retour d'un lien n'est pas réglé, aucun appel ne part : la session va
  // peut-être changer.
  const keeper = createSessionKeeper({ ...deps, post });
  const link = arrive(deps, post, () => ownEmailOf(keeper, request));
  const renew = keeper.renew;

  /** Appelle la fonction du jeu ; si le jeton est périmé, le renouvelle et réessaie une fois. */
  const call = async (path: string, body: unknown): Promise<Response> => {
    await link;
    const current = keeper.current() ?? (await renew());
    const first = await post(`/functions/v1/jeu/${path}`, body, current.access);
    if (first.status !== 401) return first;
    const renewed = await renew();
    return post(`/functions/v1/jeu/${path}`, body, renewed.access);
  };

  const readState = (payload: unknown): PlayerState => {
    if (!isRecord(payload)) throw new Error("réponse illisible");
    const state = deserializeState(JSON.stringify(payload.state));
    // Les autres humains de la saison : le serveur les envoie avec l'état, hors sauvegarde.
    const crowd = isRecord(payload.state) ? payload.state.crowd : undefined;
    return crowd === undefined ? state : withCrowd(state, readCrowd(crowd));
  };

  const fetchState: Remote["fetchState"] = async () => {
    await link;
    await bringPreviousGame({ storage: deps.storage, post, call, keeper });
    const response = await call(
      "etat",
      deps.visitInfo === undefined ? {} : { info: deps.visitInfo() },
    );
    if (!response.ok) throw new Error(`état : ${String(response.status)}`);
    const payload: unknown = await response.json();
    const state = readState(payload);
    // Le résumé d'absence vient de notre serveur, déjà calculé par le moteur.
    const absence = (payload as { absence: AbsenceSummary }).absence;
    return { state, absence };
  };

  const sendOrder: Remote["sendOrder"] = async (orderId: string, order: Order) => {
    const response = await call("ordre", { orderId, order });
    if (response.ok) return { state: readState(await response.json()) };
    // Demande refusée pour de bon (mal formée, saison fermée) : inutile d'insister,
    // on reprend simplement l'état du serveur.
    if (response.status === 400 || response.status === 403) return fetchState();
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

  const account = createAccount(post, authCall, (asked) => challengeFor(deps, asked));

  // Le compte n'existe plus : la prochaine visite en recevra un neuf.
  const community = createCommunity(call, keeper.forget);

  return { fetchState, sendOrder, account, community, session: keeper.status, link };
}
