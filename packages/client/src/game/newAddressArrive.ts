/**
 * Le déménagement d'une partie vers la nouvelle adresse du jeu (ADR 0132), à la nouvelle
 * adresse, avant que le jeu ne s'ouvre :
 *   - `askDevice` : l'ancienne adresse demande l'empreinte de cet appareil. Il tire un secret
 *     (une seule fois), le garde, et renvoie son empreinte ; le secret ne quitte pas l'appareil ;
 *   - `arriveHome` : le code arrivé est échangé, avec le secret, contre la session. Le code est
 *     gardé sur l'appareil jusqu'à une issue sûre et rejoué à chaque chargement : une réponse
 *     perdue en route ne fait jamais perdre la partie (le serveur rend la même, règle B-05).
 * Un code arrivé sans secret gardé ici n'est pas envoyé : c'est un lien que cet appareil n'a
 * pas demandé.
 *   - `returnHome` : l'ancienne adresse, son jeton refusé, renvoie son code ; on le présente
 *     au serveur, même sans le secret (règle F-06). Sans le secret, le serveur ne donne aucune
 *     session : il dit le code pris, ou l'annule pour de bon s'il attendait encore.
 */
import { addGesture } from "./gestures";
import { MOVE_LOCK, backUrl, deviceUrl, readArrival, writeArrival } from "./newAddress";
import type { Arrival, Returned } from "./newAddress";
import { MOVE_PATH } from "./newAddressMove";
import { leaveGone } from "./passageRecord";
import {
  AccountsFullError,
  SESSION_KEY,
  SESSION_LOCK,
  SessionLostError,
  createSessionKeeper,
  isRecord,
  readSession,
} from "./session";
import type { Post, SessionLocks, SessionStorage } from "./session";
import { SAVE_KEY } from "./store";

/** Ce que la nouvelle adresse a obtenu. */
export type HomeOutcome =
  | { readonly kind: "none" }
  /** Rapporter l'empreinte de l'appareil à l'ancienne adresse qui l'a demandée. */
  | { readonly kind: "go"; readonly url: string }
  | { readonly kind: "moved" }
  | { readonly kind: "unreachable" }
  | { readonly kind: "lost" }
  | { readonly kind: "crowded" }
  | {
      readonly kind: "failed";
      readonly reason: "conflict" | "expired";
      /** Le retour vers l'ancienne adresse, quand le serveur a annulé le code. */
      readonly back: string;
    };

export interface HomeDeps {
  readonly storage: SessionStorage & Pick<Storage, "removeItem">;
  readonly post: Post;
  readonly locks?: SessionLocks | undefined;
  /** L'empreinte SHA-256 d'un texte, en base64url (celle que le serveur recalcule). */
  readonly digest: (text: string) => Promise<string>;
  /** Un secret neuf de 32 octets tirés au hasard, en base64url. */
  readonly secret: () => string;
}

const NONE: HomeOutcome = { kind: "none" };
const NETWORK: HomeOutcome = { kind: "unreachable" };
const LOST: HomeOutcome = { kind: "lost" };
const CROWDED: HomeOutcome = { kind: "crowded" };
const OPEN = new Set<HomeOutcome>([NETWORK, LOST, CROWDED]);

function withLock<T>(locks: SessionLocks | undefined, name: string, run: () => Promise<T>) {
  return locks === undefined ? run() : locks.request(name, run);
}

/** L'ancienne adresse `from` demande l'empreinte de cet appareil : on la lui rapporte. */
export function askDevice(deps: HomeDeps, from: string): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, async () => {
    const kept = readArrival(deps.storage);
    // Un secret déjà tiré resservira : deux onglets partis ensemble rapportent la même empreinte.
    const arrival: Arrival = {
      ...kept,
      device: kept?.device ?? deps.secret(),
      from,
      code: kept?.code ?? null,
    };
    writeArrival(deps.storage, arrival);
    return { kind: "go", url: deviceUrl(from, await deps.digest(arrival.device)) };
  });
}

/** La réponse de `prendre`, avec le jeton qui l'a demandée. */
async function take(deps: HomeDeps, code: string, device: string) {
  const keeper = createSessionKeeper({ storage: deps.storage, post: deps.post, locks: deps.locks });
  const current = keeper.current() ?? (await keeper.renew());
  const body = { prendre: code, preuve: device };
  const reply = await deps.post(MOVE_PATH, body, current.access);
  if (reply.status !== 401) return { reply, token: current.access };
  const renewed = await keeper.renew();
  return { reply: await deps.post(MOVE_PATH, body, renewed.access), token: renewed.access };
}

/**
 * La session reçue devient celle de l'appareil, et l'arrivée gardée s'efface d'un même geste :
 * rejouée après, elle rendrait une session déjà servie. Le compte d'ici, vide, s'en va.
 */
async function settle(deps: HomeDeps, session: unknown, token: string): Promise<HomeOutcome> {
  const moved = readSession(session);
  if (moved === null) return NETWORK;
  await withLock(deps.locks, SESSION_LOCK, () => {
    deps.storage.setItem(SESSION_KEY, JSON.stringify(moved));
    leaveGone(deps.storage);
    writeArrival(deps.storage, null);
    // La partie gardée sur l'appareil était celle du compte d'ici : elle attend celle du serveur.
    deps.storage.removeItem(SAVE_KEY);
    return Promise.resolve();
  });
  const isDeleted = await deps.post("/functions/v1/jeu/supprimer", { confirm: true }, token).then(
    ({ ok }) => ok,
    () => false,
  );
  if (!isDeleted) addGesture(deps.storage, "arrivalAccountKept");
  return { kind: "moved" };
}

/** Les issues d'un code fini sans avoir été pris : la partie est restée à l'ancienne adresse. */
const ENDED = new Set<unknown>(["conflict", "expired", "cancelled", "unknown"]);

function unsettled(status: unknown, back: string, returned: boolean): HomeOutcome {
  // Fini sans avoir été pris (ou purgé, donc jamais pris) : l'ancienne adresse reprend sa
  // partie. Jamais un renvoi muet vers un jeu vide.
  if (returned && ENDED.has(status)) return { kind: "go", url: back };
  if (status === "conflict") return { kind: "failed", reason: "conflict", back };
  if (status === "expired" || status === "cancelled") {
    return { kind: "failed", reason: "expired", back };
  }
  return status === "gone" || status === "unknown" ? NONE : NETWORK;
}

/**
 * Un code, avec le secret de l'appareil : son issue, ou une panne de réseau. `returned` : un
 * code renvoyé par l'ancienne adresse, qui attend qu'on lui dise s'il est fini.
 */
async function exchange(
  deps: HomeDeps,
  arrival: Arrival,
  code: string,
  returned = false,
): Promise<HomeOutcome> {
  try {
    const { reply, token } = await take(deps, code, arrival.device);
    if (!reply.ok) return NETWORK;
    const body: unknown = await reply.json();
    const status = isRecord(body) ? body.status : null;
    if (status === "moved" && isRecord(body)) return await settle(deps, body.session, token);
    if (status === "same") return { kind: "moved" };
    return unsettled(status, backUrl(arrival.from, code), returned);
  } catch (error) {
    if (error instanceof SessionLostError) return LOST;
    return error instanceof AccountsFullError ? CROWDED : NETWORK;
  }
}

/**
 * À la nouvelle adresse : le code gardé d'abord (une réponse perdue), puis celui du fragment
 * (déjà effacé de l'adresse). L'arrivée gardée ne s'efface que sur une issue sûre.
 */
async function arrive(deps: HomeDeps, fresh: string | null): Promise<HomeOutcome> {
  const arrival = readArrival(deps.storage);
  // Un code sans le secret de cet appareil : un lien qu'il n'a pas demandé, rien n'est envoyé.
  if (arrival === null) return NONE;
  const codes = [arrival.code, arrival.next ?? null, fresh].filter(
    (code, index, all): code is string => code !== null && all.indexOf(code) === index,
  );
  let outcome = NONE;
  let failed: string | null = null;
  for (const [index, code] of codes.entries()) {
    writeArrival(deps.storage, {
      ...arrival,
      ...(failed === null ? { code } : { code, next: failed }),
    });
    const answer = await exchange(deps, arrival, code);
    const next = codes[index + 1];
    if (answer === LOST && next !== undefined)
      writeArrival(deps.storage, { ...arrival, code, next });
    if (OPEN.has(answer)) return answer;
    if (answer !== NONE) [outcome, failed] = [answer, code];
    if (answer.kind === "moved") break;
  }
  if (codes.length > 0) writeArrival(deps.storage, null);
  return outcome;
}

/** À la nouvelle adresse, avec le code du fragment s'il y en a un. */
export function arriveHome(deps: HomeDeps, fresh: string | null): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, () => arrive(deps, fresh));
}

/**
 * À la nouvelle adresse, un code renvoyé par l'ancienne. Le secret gardé ici ne sert que pour un
 * code gardé (ou une arrivée sans code encore) : présenté pour un autre code, il ferait
 * redonner une session déjà servie. Sinon, un secret jetable, qui ne prend rien.
 */
export function returnHome(deps: HomeDeps, returned: Returned): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, async () => {
    const kept = readArrival(deps.storage);
    const mine =
      kept !== null && (kept.code === null || [kept.code, kept.next].includes(returned.code));
    const device = mine ? kept.device : deps.secret();
    const arrival: Arrival = { device, from: returned.from, code: returned.code };
    const next = (mine ? [kept.code, kept.next] : []).find(
      (code): code is string => typeof code === "string" && code !== returned.code,
    );
    if (mine) writeArrival(deps.storage, next === undefined ? arrival : { ...arrival, next });
    const outcome = await exchange(deps, arrival, returned.code, true);
    if (mine && !OPEN.has(outcome)) {
      const done = next === undefined || outcome.kind === "moved";
      writeArrival(deps.storage, done ? null : { ...arrival, code: next });
    }
    if (kept === null && outcome === LOST) writeArrival(deps.storage, arrival);
    return outcome;
  });
}
