/**
 * Les notifications sur le téléphone, côté serveur (QV-20, ADR 0083) :
 *   - `POST …/notifications` : lire la clé publique du serveur et les sortes d'un appareil,
 *     abonner un appareil (ou changer ses sortes), le désabonner ;
 *   - après chaque visite et chaque ordre, les prochains instants à prévenir, demandés au moteur
 *     (`notifyMoments`) et écrits en base pour ce joueur (`prevoir_notifications`) ;
 *   - la fonction `pousser`, appelée par la tâche planifiée de la base : elle prend un lot de
 *     notifications dues, les chiffre pour chaque appareil, les envoie au service d'envoi de son
 *     navigateur, puis note ce qui est parti et ce qui est perdu ; un lot plein en appelle un
 *     autre, jusqu'à un plafond (`NOTIFY.rounds`, `NOTIFY.roundsBudgetMs`).
 * L'adresse d'un appareil n'entre jamais dans le journal (règle B-16) : seulement le service.
 * Aucune règle de jeu ici : les instants viennent du moteur. Le message ne dit que la sorte,
 * jamais un nom, une place ou un chiffre de la partie.
 */
import { notifyMoments } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { NOTIFY, NOTIFY_KINDS, PUSH_HOSTS, en, fr } from "@o27/data";
import type { NotifyKind } from "@o27/data";
import { dayOf } from "./community";
import { DbFailure, isRecord, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import {
  encryptPush,
  newVapidJwk,
  originOf,
  toB64url,
  utf8,
  vapidAuthorization,
  vapidFromJwk,
} from "./push";
import type { PushCrypto, VapidKeys } from "./push";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Qui envoie, pour les services d'envoi (RFC 8292) : l'adresse du jeu. */
const SUBJECT = "https://origins-27.pages.dev";
/** Un jeton signé vaut 6 heures (12 au plus, RFC 8292). */
const TOKEN_MS = 6 * 60 * MINUTE_MS;

/** Vrai si l'adresse d'envoi est celle d'un service de navigateur connu, en `https`. */
export function isPushEndpoint(endpoint: string): boolean {
  if (endpoint.length > 1000 || !/^https:\/\/[a-z0-9.-]+\/[\x21-\x7e]*$/.test(endpoint)) {
    return false;
  }
  const host = /^https:\/\/([a-z0-9.-]+)\//.exec(endpoint)?.[1] ?? "";
  return PUSH_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));
}

/** Ce que demande l'appareil. */
export type NotifyRequest =
  | { readonly action: "read"; readonly endpoint: string | null }
  | {
      readonly action: "subscribe";
      readonly endpoint: string;
      readonly p256dh: string;
      readonly auth: string;
      readonly kinds: readonly NotifyKind[];
      readonly lang: "fr" | "en";
    }
  | { readonly action: "unsubscribe"; readonly endpoint: string };

const isKind = (value: unknown): value is NotifyKind =>
  typeof value === "string" && (NOTIFY_KINDS as readonly string[]).includes(value);

/** Une adresse d'envoi connue, ou `null`. */
function readEndpoint(value: unknown): string | null {
  return typeof value === "string" && isPushEndpoint(value) ? value : null;
}

/** Une clé de l'appareil en base64url, de la longueur dite, ou `null`. */
function readKey(value: unknown, length: number): string | null {
  return typeof value === "string" && value.length === length && /^[A-Za-z0-9_-]+$/.test(value)
    ? value
    : null;
}

/** Les sortes choisies : au moins une, chacune connue, sans doublon ; sinon `null`. */
function readKinds(value: unknown): NotifyKind[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const kinds = value.filter(isKind);
  return kinds.length === value.length && new Set(kinds).size === kinds.length ? kinds : null;
}

/** Un abonnement relu ; `null` s'il manque quoi que ce soit. */
function readSubscribe(body: Readonly<Record<string, unknown>>, endpoint: string) {
  const p256dh = readKey(body.p256dh, 87);
  const auth = readKey(body.auth, 22);
  const kinds = readKinds(body.kinds);
  const lang = (["fr", "en"] as const).find((each) => each === body.lang) ?? null;
  if (p256dh === null || auth === null || kinds === null || lang === null) return null;
  return { action: "subscribe" as const, endpoint, p256dh, auth, kinds, lang };
}

/** Les champs permis pour chaque demande ; un champ de plus et elle est refusée. */
const FIELDS: Readonly<Record<NotifyRequest["action"], readonly string[]>> = {
  read: ["action", "endpoint"],
  unsubscribe: ["action", "endpoint"],
  subscribe: ["action", "endpoint", "p256dh", "auth", "kinds", "lang"],
};

/** Vrai si `body` n'a que des champs permis pour son action. */
function onlyKnownFields(body: Readonly<Record<string, unknown>>): boolean {
  const action = body.action;
  if (action !== "read" && action !== "unsubscribe" && action !== "subscribe") return false;
  return Object.keys(body).every((key) => FIELDS[action].includes(key));
}

/** La demande relue ; `null` si elle n'a pas exactement la forme attendue (règle B-02). */
export function readNotifyRequest(body: unknown): NotifyRequest | null {
  if (!isRecord(body) || !onlyKnownFields(body)) return null;
  const { action } = body;
  const endpoint = readEndpoint(body.endpoint);
  if (action === "read") {
    const absent = body.endpoint === undefined || body.endpoint === null;
    return absent || endpoint !== null ? { action, endpoint } : null;
  }
  if (endpoint === null) return null;
  if (action === "unsubscribe") return { action, endpoint };
  return action === "subscribe" ? readSubscribe(body, endpoint) : null;
}

async function call(db: DbClient, name: string, args: Readonly<Record<string, unknown>>) {
  const { data, error } = await db.rpc(name, args);
  if (error !== null) throw new DbFailure(error);
  return data;
}

/**
 * La paire de clés du serveur : relue dans le coffre de la base, ou fabriquée la première fois.
 * Si deux passages la fabriquent en même temps, la base n'en garde qu'une et la rend aux deux.
 */
export async function serverKeys(db: DbClient, crypto: PushCrypto): Promise<VapidKeys> {
  let text = await call(db, "lire_cle_push", {});
  if (text === null) text = await call(db, "poser_cle_push", { p_cle: await newVapidJwk(crypto) });
  const keys = typeof text === "string" ? await vapidFromJwk(crypto, text) : null;
  if (keys === null) throw unreadable("clé des notifications");
  return keys;
}

export interface NotifyDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
  /** Le calcul de la plateforme ; sans lui, pas de notification (`read` répond sans clé). */
  readonly push?: PushCrypto | undefined;
}

async function answer(
  deps: NotifyDeps,
  playerId: string,
  request: NotifyRequest,
): Promise<GameResponse> {
  const now = deps.clock();
  if (request.action === "read") {
    const publicKey =
      deps.push === undefined ? null : toB64url((await serverKeys(deps.db, deps.push)).publicRaw);
    const found =
      request.endpoint === null
        ? null
        : await call(deps.db, "lire_abonnement", {
            p_joueur: playerId,
            p_adresse: request.endpoint,
          });
    const kinds = Array.isArray(found) ? found.filter(isKind) : [];
    return json(STATUS.done, { status: "done", publicKey, kinds });
  }
  if (request.action === "unsubscribe") {
    await call(deps.db, "retirer_abonnement", {
      p_joueur: playerId,
      p_adresse: request.endpoint,
      p_jour: dayOf(now),
    });
    return json(STATUS.done, { status: "done" });
  }
  await call(deps.db, "ecrire_abonnement", {
    p_joueur: playerId,
    p_adresse: request.endpoint,
    p_cle: request.p256dh,
    p_secret: request.auth,
    p_sortes: request.kinds,
    p_langue: request.lang,
    p_maintenant: now,
    p_jour: dayOf(now),
    p_max: NOTIFY.devicesMax,
  });
  return json(STATUS.done, { status: "done" });
}

/** POST …/notifications. Une panne de la base est journalisée et répond 500. */
export async function handleNotifications(
  deps: NotifyDeps,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const request = readNotifyRequest(body);
  if (request === null) return json(STATUS.invalid, { status: "invalid" });
  try {
    return await answer(deps, playerId, request);
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}

/**
 * Ce que `prevoir_notifications` reçoit après une visite ou un ordre : les instants du moteur,
 * et si c'est une visite (pour compter celle qui suit un envoi). La base n'écrit rien si le
 * joueur n'a aucun appareil abonné.
 */
export function plannedNotifications(
  playerId: string,
  state: PlayerState,
  visit: boolean,
): Readonly<Record<string, unknown>> {
  return {
    p_joueur: playerId,
    p_moments: notifyMoments(state),
    p_maintenant: state.now,
    p_visite: visit,
    p_jour: dayOf(state.now),
    p_fenetre_ms: NOTIFY.visitWindowMinutes * MINUTE_MS,
  };
}

/** Un envoi au service d'un navigateur : l'adresse, les en-têtes, le corps chiffré. */
export interface PushRequest {
  readonly endpoint: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Uint8Array;
  /** Le temps maximal de l'envoi (règle B-15), au-delà duquel il est abandonné. */
  readonly timeoutMs: number;
}

export interface PusherDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
  readonly crypto: PushCrypto;
  /** Envoie et rend le code HTTP du service ; une panne ou un délai dépassé rejette. */
  readonly send: (request: PushRequest) => Promise<number>;
}

interface Delivery {
  readonly endpoint: string;
  readonly p256dh: string;
  readonly auth: string;
  readonly lang: "fr" | "en";
  readonly kind: NotifyKind;
}

/** Un lot pris : les envois à faire, et combien de notifications ont été prises. */
interface Batch {
  readonly deliveries: readonly Delivery[];
  readonly taken: number;
}

function readBatch(data: unknown): Batch | null {
  if (!isRecord(data)) return null;
  const deliveries = readDeliveries(data.envois);
  const taken = data.prises;
  if (deliveries === null || typeof taken !== "number" || !Number.isSafeInteger(taken)) {
    return null;
  }
  return { deliveries, taken };
}

function readDeliveries(data: unknown): Delivery[] | null {
  if (!Array.isArray(data)) return null;
  const out: Delivery[] = [];
  for (const row of data) {
    if (!isRecord(row)) return null;
    const { endpoint, p256dh, auth, lang, kind } = row;
    if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") {
      return null;
    }
    if ((lang !== "fr" && lang !== "en") || !isKind(kind)) return null;
    out.push({ endpoint, p256dh, auth, lang, kind });
  }
  return out;
}

/** Le message, dans la langue de l'appareil : la sorte, son titre et son texte. */
export function pushMessage(kind: NotifyKind, lang: "fr" | "en"): string {
  const texts = lang === "fr" ? fr : en;
  const fill = (text: string): string =>
    text.replaceAll("{minutes}", String(NOTIFY.shieldLeadMinutes));
  return JSON.stringify({
    kind,
    title: fill(texts[`push.${kind}.title`]),
    body: fill(texts[`push.${kind}.body`]),
  });
}

type Sent = "sent" | "lost" | "failed";

async function deliver(
  deps: PusherDeps,
  keys: VapidKeys,
  tokens: Map<string, Promise<string>>,
  delivery: Delivery,
): Promise<Sent> {
  const origin = originOf(delivery.endpoint);
  if (origin === null || !isPushEndpoint(delivery.endpoint)) return "lost";
  const body = await encryptPush(
    deps.crypto,
    delivery,
    utf8(pushMessage(delivery.kind, delivery.lang)),
  );
  if (body === null) return "lost";
  // Un jeton signé par service d'envoi et par passage, pas un par appareil.
  let token = tokens.get(origin);
  if (token === undefined) {
    token = vapidAuthorization(deps.crypto, keys, origin, SUBJECT, deps.clock() + TOKEN_MS);
    tokens.set(origin, token);
  }
  const status = await deps.send({
    endpoint: delivery.endpoint,
    headers: {
      Authorization: await token,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(NOTIFY.ttlSeconds),
      Urgency: delivery.kind === "attack" ? "high" : "normal",
    },
    body,
    timeoutMs: NOTIFY.sendTimeoutMs,
  });
  if (status >= 200 && status < 300) return "sent";
  // 404 et 410 : l'appareil s'est désabonné chez son navigateur (RFC 8030, partie 7.3).
  if (status === 404 || status === 410) return "lost";
  // Jamais l'adresse dans le journal (règle B-16) : le code et le service seulement.
  deps.log(new Error(`Envoi refusé par ${origin} : ${String(status)}`));
  return "failed";
}

/** Ce qu'un lot a donné. */
interface RoundResult {
  readonly taken: number;
  readonly sent: number;
  readonly lost: number;
}

/**
 * Un lot : prendre les notifications dues, les envoyer toutes ensemble, noter ce qui est parti
 * et ce qui est perdu. Deux appels à la base, quel que soit le lot (règle B-12), plus la clé du
 * serveur au premier lot qui a quelque chose à envoyer.
 */
async function pushRound(
  deps: PusherDeps,
  keysOf: () => Promise<VapidKeys>,
  now: number,
): Promise<RoundResult> {
  const batch = readBatch(
    await call(deps.db, "prendre_notifications", {
      p_maintenant: now,
      p_limite: NOTIFY.batch,
      p_retard_ms: NOTIFY.lateMinutes * MINUTE_MS,
      p_jour: dayOf(now),
    }),
  );
  if (batch === null) throw unreadable("prendre_notifications");
  const keys = batch.deliveries.length === 0 ? null : await keysOf();
  const tokens = new Map<string, Promise<string>>();
  const results = await Promise.all(
    batch.deliveries.map((delivery) =>
      keys === null
        ? Promise.resolve<Sent>("failed")
        : deliver(deps, keys, tokens, delivery).catch((): Sent => {
            // L'erreur d'un envoi peut contenir l'adresse de l'appareil : jamais au journal.
            deps.log(new Error(`Envoi en panne vers ${originOf(delivery.endpoint) ?? "?"}`));
            return "failed";
          }),
    ),
  );
  const sent: Partial<Record<NotifyKind, number>> = {};
  const lost: string[] = [];
  batch.deliveries.forEach((delivery, index) => {
    if (results[index] === "sent") sent[delivery.kind] = (sent[delivery.kind] ?? 0) + 1;
    if (results[index] === "lost") lost.push(delivery.endpoint);
  });
  await call(deps.db, "noter_envois", {
    p_jour: dayOf(now),
    p_envois: sent,
    p_perdues: lost,
    p_garder_jours: NOTIFY.statsKeepDays,
    p_maintenant: now,
    p_inactif_ms: NOTIFY.idleDays * DAY_MS,
  });
  const total = Object.values(sent).reduce((sum, count) => sum + count, 0);
  return { taken: batch.taken, sent: total, lost: lost.length };
}

/** La clé de la tâche a 64 signes hexadécimaux : autre chose est refusé sans toucher la base. */
const TASK_KEY = /^[0-9a-f]{64}$/;

/**
 * La fonction `pousser` : une clé mal formée est refusée tout de suite ; puis la base reconnaît
 * l'appelant et compte l'appel sur sa ligne (règle B-08, `NOTIFY.pushCallsMax` par minute pour la
 * tâche, autant pour tous les inconnus ensemble : ils ne prennent jamais la place de la tâche) ;
 * puis des lots, tant que le précédent était plein, jusqu'à `NOTIFY.rounds` lots et
 * `NOTIFY.roundsBudgetMs` : le débit suit la file, avec un plafond.
 */
export function createPusher(
  deps: PusherDeps,
): (request: { readonly method: string; readonly key: string | null }) => Promise<GameResponse> {
  return async (request) => {
    if (request.method !== "POST") return json(405, { error: "method" });
    if (request.key === null || !TASK_KEY.test(request.key)) return json(401, { status: "auth" });
    try {
      const start = deps.clock();
      const verdict = await call(deps.db, "verifier_cle_pousser", {
        p_cle: request.key,
        p_max: NOTIFY.pushCallsMax,
        p_fenetre_ms: MINUTE_MS,
        p_maintenant: start,
      });
      if (verdict === "trop") return json(STATUS.tooMany, { status: "tooMany" });
      if (verdict !== "ok") return json(401, { status: "auth" });
      let keys: Promise<VapidKeys> | null = null;
      const keysOf = (): Promise<VapidKeys> => (keys ??= serverKeys(deps.db, deps.crypto));
      const total = { sent: 0, lost: 0, rounds: 0 };
      for (let round = 0; round < NOTIFY.rounds; round += 1) {
        const result = await pushRound(deps, keysOf, deps.clock());
        total.sent += result.sent;
        total.lost += result.lost;
        total.rounds += 1;
        if (result.taken < NOTIFY.batch || deps.clock() - start >= NOTIFY.roundsBudgetMs) break;
      }
      return json(STATUS.done, { status: "done", ...total });
    } catch (error) {
      deps.log(error);
      return serverError();
    }
  };
}
