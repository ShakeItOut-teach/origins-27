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
import { MOVE_LOCK, backUrl, deviceUrl, goneUrl, readArrival, writeArrival } from "./newAddress";
import type { Arrival, Returned } from "./newAddress";
import { MOVE_PATH } from "./newAddressMove";
import { SESSION_KEY, SESSION_LOCK, createSessionKeeper, isRecord, readSession } from "./session";
import type { Post, SessionLocks, SessionStorage } from "./session";
import { SAVE_KEY } from "./store";

/** Ce que la nouvelle adresse a obtenu. */
export type HomeOutcome =
  | { readonly kind: "none" }
  /** Rapporter l'empreinte de l'appareil à l'ancienne adresse qui l'a demandée. */
  | { readonly kind: "go"; readonly url: string }
  | { readonly kind: "moved" }
  | {
      readonly kind: "failed";
      readonly reason: "conflict" | "expired" | "network";
      /** Le retour vers l'ancienne adresse, quand le serveur a annulé le code. */
      readonly back: string | null;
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
const NETWORK: HomeOutcome = { kind: "failed", reason: "network", back: null };

function withLock<T>(locks: SessionLocks | undefined, name: string, run: () => Promise<T>) {
  return locks === undefined ? run() : locks.request(name, run);
}

/** L'ancienne adresse `from` demande l'empreinte de cet appareil : on la lui rapporte. */
export function askDevice(deps: HomeDeps, from: string): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, async () => {
    const kept = readArrival(deps.storage);
    // Un secret déjà tiré resservira : deux onglets partis ensemble rapportent la même empreinte.
    const arrival: Arrival = {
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
    writeArrival(deps.storage, null);
    // La partie gardée sur l'appareil était celle du compte d'ici : elle attend celle du serveur.
    deps.storage.removeItem(SAVE_KEY);
    return Promise.resolve();
  });
  // Le serveur a vérifié que ce compte n'avait rien (ni courriel, ni récolte). S'il reste, il
  // garde une place dans un monde : on le supprime, et un échec n'est qu'un compte vide de plus.
  await deps.post("/functions/v1/jeu/supprimer", { confirm: true }, token).catch(() => undefined);
  return { kind: "moved" };
}

/** Les issues d'un code fini sans avoir été pris : la partie est restée à l'ancienne adresse. */
const ENDED = new Set<unknown>(["conflict", "expired", "cancelled", "unknown"]);

function takenUrl(arrival: Arrival, code: string, status: unknown, returned: boolean) {
  const { from } = arrival;
  if (status === "gone" && arrival.code === code) return backUrl(from, code);
  return returned && (status === "gone" || status === "same") ? goneUrl(from, code) : null;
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
    const back = backUrl(arrival.from, code);
    // Fini sans avoir été pris (ou purgé, donc jamais pris) : l'ancienne adresse reprend sa
    // partie. Jamais un renvoi muet vers un jeu vide.
    if (returned && ENDED.has(status)) return { kind: "go", url: back };
    const url = takenUrl(arrival, code, status, returned);
    if (url !== null) return { kind: "go", url };
    if (status === "same") return { kind: "moved" };
    if (status === "conflict") return { kind: "failed", reason: "conflict", back };
    if (status === "expired" || status === "cancelled") {
      return { kind: "failed", reason: "expired", back };
    }
    return status === "gone" || status === "unknown" ? NONE : NETWORK;
  } catch {
    // Pas de réseau, ou une réponse illisible : le code reste gardé, on réessaiera.
    return NETWORK;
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
  const codes = [arrival.code, fresh].filter(
    (code, index, all): code is string => code !== null && all.indexOf(code) === index,
  );
  let outcome = NONE;
  for (const code of codes) {
    writeArrival(deps.storage, { ...arrival, code });
    outcome = await exchange(deps, arrival, code);
    if (outcome === NETWORK) return outcome;
    if (outcome.kind === "moved") break;
  }
  if (codes.length > 0) writeArrival(deps.storage, null);
  return outcome;
}

/** À la nouvelle adresse, avec le code du fragment s'il y en a un. */
export function arriveHome(deps: HomeDeps, fresh: string | null): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, () => arrive(deps, fresh));
}

/**
 * À la nouvelle adresse, un code renvoyé par l'ancienne. Le secret gardé ici ne sert que pour ce
 * code (ou une arrivée qui n'a pas encore reçu le sien) : présenté pour un autre code, il ferait
 * redonner une session déjà servie. Sinon, un secret jetable, qui ne prend rien.
 */
export function returnHome(deps: HomeDeps, returned: Returned): Promise<HomeOutcome> {
  return withLock(deps.locks, MOVE_LOCK, async () => {
    const kept = readArrival(deps.storage);
    const mine = kept !== null && (kept.code === null || kept.code === returned.code);
    const device = mine ? kept.device : deps.secret();
    const outcome = await exchange(
      deps,
      { device, from: returned.from, code: mine ? kept.code : null },
      returned.code,
      true,
    );
    if (mine && outcome !== NETWORK) writeArrival(deps.storage, null);
    return outcome;
  });
}
