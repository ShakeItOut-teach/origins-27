/**
 * Avant que le jeu ne s'ouvre : le déménagement vers la nouvelle adresse (ADR 0132). Ici, on
 * branche le navigateur (adresse de la page, stockage, réseau, notifications, calcul) ; la
 * décision est dans `game/newAddressMove.ts` (l'ancienne adresse) et `game/newAddressArrive.ts`
 * (la nouvelle), qui se chargent à la demande : un joueur déjà à la bonne adresse, sans
 * déménagement en cours, n'en charge rien (règle F-15).
 *
 * Rien ne fige la page : chaque appel a une durée maximale, le tout aussi, une attente visible
 * s'affiche pendant le transfert, et une panne imprévue montre la fenêtre au lieu d'une page
 * blanche.
 */
import { cutLate } from "./game/callTime";
import { bringsCode, isLinkReturn, readLinkReturn } from "./game/linkAddress";
import {
  ARRIVAL_PARAM,
  STAY_KEY,
  askingHostIn,
  codeIn,
  deviceCrypto,
  homeUrl,
  isFormerHost,
  readArrival,
  readJson,
  readPending,
  returnedIn,
} from "./game/newAddress";
import { isEngaged, isGone } from "./game/passageRecord";
import type { PageLocation } from "./game/newAddress";
import type { PushHandle } from "./game/newAddressMove";
import { LINK_KEY } from "./game/session";
import type { Post, SessionLocks } from "./game/session";
import type { AddressView } from "./ui/AddressMoveSheet";

/** Ce que la fenêtre du déménagement montre, et comment refaire la demande. */
export interface AddressBoot {
  readonly view: AddressView | { readonly kind: "crowded" };
  readonly retry: () => void;
}

export interface Server {
  readonly url: string;
  readonly key: string;
}

/** Ce que le déménagement prend au navigateur : tout passe par ici, et se remplace en test. */
export interface Browser {
  readonly location: PageLocation;
  readonly referrer: string;
  /** Le stockage de l'appareil ; il peut être refusé (et lever une erreur). */
  readonly storage: () => Storage;
  readonly locks: SessionLocks | undefined;
  readonly fetch: typeof fetch;
  /** Effacer le fragment de l'adresse, sans recharger ni laisser de trace dans l'historique. */
  readonly eraseHash: () => void;
  readonly restoreHash: () => void;
  /** Partir pour une autre adresse ; la page ne revient pas. */
  readonly go: (url: string) => void;
  readonly reload: () => void;
  readonly now: () => number;
  readonly later: (run: () => void, ms: number) => void;
  readonly push: () => Promise<PushHandle | null>;
  readonly digest: (text: string) => Promise<string>;
  readonly secret: () => string;
  /** Montrer l'attente pendant le transfert. */
  readonly wait: () => void;
}

/** La durée maximale de tout le déménagement avant que la fenêtre ne propose de réessayer. */
export const SETTLE_MS = 30_000;
/** Le temps laissé aux notifications pour se taire : le départ ne les attend pas plus. */
const SILENCE_MS = 2000;

export const briefly = (browser: Pick<Browser, "later">, work: Promise<void>): Promise<void> =>
  Promise.race([
    work,
    new Promise<void>((resolve) => {
      browser.later(resolve, SILENCE_MS);
    }),
  ]);

/** Un appel au serveur, coupé au bout de `CALL_MS`. */
export function postTo(server: Server, browser: Pick<Browser, "fetch" | "later">): Post {
  return (path, body, token) =>
    browser.fetch(`${server.url}${path}`, {
      method: "POST",
      signal: cutLate(browser.later),
      headers: {
        apikey: server.key,
        "Content-Type": "application/json",
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
}

/** Ne jamais rendre la main : la page s'en va. */
function never(): Promise<never> {
  return new Promise<never>(() => undefined);
}

function showing(browser: Browser, view: AddressBoot["view"]): AddressBoot {
  return { view, retry: browser.reload };
}

/** Une issue qui bloque tout : rien ne s'ouvre ; réessayer, c'est recharger. */
function stuck(browser: Browser, kind: "unreachable" | "crowded" = "unreachable"): AddressBoot {
  if (browser.location.hash.includes(ARRIVAL_PARAM)) browser.restoreHash();
  return showing(browser, { kind });
}

/** Le stockage, ou `null` s'il est refusé : sans lui, il n'y a ni partie ni déménagement. */
function storageOf(browser: Browser): Storage | null {
  try {
    const storage = browser.storage();
    storage.getItem(STAY_KEY);
    return storage;
  } catch {
    // Stockage refusé par le navigateur : aucune session n'a pu y être gardée.
    return null;
  }
}

function leavesLink(at: PageLocation, storage: Storage): boolean {
  if (!isLinkReturn(at)) return false;
  return !bringsCode(at) || readJson(storage, LINK_KEY)?.purpose !== "link";
}

function tellingLink(url: string): string {
  const next = new URL(url);
  next.searchParams.set("error_code", "otp_expired");
  return next.href;
}

async function atFormer(browser: Browser, post: Post, storage: Storage) {
  const move = await import("./game/newAddressMove");
  const outcome = await move.leaveFormer({
    storage,
    post,
    locks: browser.locks,
    at: browser.location,
    referrer: browser.referrer,
    now: browser.now,
    beforeLeave: (access) => briefly(browser, move.silencePush(browser.push, post, access)),
  });
  if (outcome.kind === "go") {
    browser.go(leavesLink(browser.location, storage) ? tellingLink(outcome.url) : outcome.url);
    return never();
  }
  if (outcome.kind === "play") return null;
  return outcome.kind === "stay" ? showing(browser, outcome) : stuck(browser);
}

async function atHome(browser: Browser, post: Post, storage: Storage) {
  const arrive = await import("./game/newAddressArrive");
  const deps = {
    storage,
    post,
    locks: browser.locks,
    digest: browser.digest,
    secret: browser.secret,
  };
  const asking = askingHostIn(browser.location.hash);
  if (asking !== null) {
    const asked = await arrive.askDevice(deps, asking);
    if (asked.kind === "go") browser.go(asked.url);
    return never();
  }
  const code = codeIn(browser.location.hash, ARRIVAL_PARAM);
  const returned = returnedIn(browser.location.hash);
  const outcome = await (returned === null
    ? arrive.arriveHome(deps, code)
    : arrive.returnHome(deps, returned));
  // Un code renvoyé, fini sans avoir été pris : l'ancienne adresse reprend sa partie.
  if (outcome.kind === "go") {
    const told = readLinkReturn(browser.location).kind === "refused";
    browser.go(told ? tellingLink(outcome.url) : outcome.url);
    return never();
  }
  if (outcome.kind === "none" || outcome.kind === "lost") return null;
  return outcome.kind === "unreachable" || outcome.kind === "crowded"
    ? stuck(browser, outcome.kind)
    : showing(browser, outcome);
}

/** Le déménagement à faire, borné dans le temps : `null` s'il n'y a rien à dire. */
async function settle(server: Server, browser: Browser, storage: Storage, former: boolean) {
  browser.wait();
  const post = postTo(server, browser);
  const work = former ? atFormer(browser, post, storage) : atHome(browser, post, storage);
  const late = new Promise<"late">((resolve) => {
    browser.later(() => {
      resolve("late");
    }, SETTLE_MS);
  });
  const settled = await Promise.race([work, late]);
  return settled === "late" ? stuck(browser) : settled;
}

function isArriving(at: PageLocation, storage: Storage): boolean {
  return at.hash.includes(ARRIVAL_PARAM) || (readArrival(storage)?.code ?? null) !== null;
}

/**
 * Le déménagement, s'il y a lieu : `null` quand il n'y a rien à dire. À l'ancienne adresse,
 * sans partie ou après l'avoir confiée, la page part pour la nouvelle et ne rend jamais la main.
 */
export async function settleAddress(
  server: Server | null,
  browser: Browser,
): Promise<AddressBoot | null> {
  const at = browser.location;
  if (at.hash.includes(ARRIVAL_PARAM)) browser.eraseHash();
  if (server === null) return null;
  const former = isFormerHost(at.hostname);
  const storage = storageOf(browser);
  const linked = former && isLinkReturn(at);
  if (linked && (storage === null || readPending(storage) === null)) return null;
  if (storage === null) {
    if (!former) return null;
    browser.go(homeUrl(at, browser.referrer));
    return never();
  }
  if (former ? isEngaged(storage) || isGone(storage) : !isArriving(at, storage)) return null;
  try {
    const settled = await settle(server, browser, storage, former);
    return linked && settled?.view.kind === "stay" ? null : settled;
  } catch {
    // Une panne imprévue (un fichier du jeu qui ne vient pas…) : la fenêtre, pas une page blanche.
    return stuck(browser);
  }
}

/** À l'ancienne adresse, après un échec : le joueur relance lui-même le déménagement. */
export function moveAgain(browser: Pick<Browser, "storage" | "reload">): void {
  try {
    browser.storage().setItem(STAY_KEY, "");
  } catch {
    // Stockage refusé : le rechargement retombera sur la même fenêtre.
  }
  browser.reload();
}

function tabLocks(): SessionLocks | undefined {
  const locks = (navigator as { locks?: LockManager }).locks;
  return locks === undefined
    ? undefined
    : { request: (name, run) => locks.request(name, () => run()) };
}

/** L'abonnement aux notifications de cette adresse, sans attendre un programme absent. */
async function pushHandle(): Promise<PushHandle | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const found = await registration?.pushManager.getSubscription();
  return found === null || found === undefined
    ? null
    : { endpoint: found.endpoint, unsubscribe: () => found.unsubscribe() };
}

/** Le vrai navigateur ; `wait` montre l'attente pendant le transfert, `now` donne l'heure. */
export function browserSide(wait: () => void, now: () => number): Browser {
  const page = window.location;
  const { hash } = page;
  return {
    location: {
      hostname: page.hostname,
      pathname: page.pathname,
      search: page.search,
      hash,
    },
    referrer: document.referrer,
    storage: () => window.localStorage,
    locks: tabLocks(),
    fetch: (input, init) => window.fetch(input, init),
    eraseHash: () => {
      window.history.replaceState(null, "", page.pathname + page.search);
    },
    restoreHash: () => {
      window.history.replaceState(null, "", page.pathname + page.search + hash);
    },
    go: (url) => {
      page.replace(url);
    },
    reload: () => {
      page.reload();
    },
    now,
    later: (run, ms) => {
      window.setTimeout(run, ms);
    },
    push: pushHandle,
    ...deviceCrypto(window.crypto),
    wait,
  };
}
