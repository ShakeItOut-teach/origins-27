/**
 * Avant que le jeu ne s'ouvre : le déménagement vers la nouvelle adresse (ADR 0132). Ici, on
 * branche le navigateur (adresse de la page, stockage, réseau, notifications) ; la décision est
 * dans `game/newAddressMove.ts`, qui se charge à la demande : un joueur déjà à la bonne
 * adresse, sans code, n'en charge rien (règle F-15).
 */
import { ARRIVAL_PARAM, STAY_KEY, codeIn, isFormerHost } from "./game/newAddress";
import type { PageLocation } from "./game/newAddress";
import { isLinkReturn } from "./game/linkAddress";
import type { FormerOutcome, HomeOutcome } from "./game/newAddressMove";
import type { Post, SessionLocks } from "./game/session";
import type { AddressView } from "./ui/AddressMoveSheet";

/** Ce que la fenêtre du déménagement montre, et comment refaire la demande. */
export interface AddressBoot {
  readonly view: AddressView;
  readonly retry: () => Promise<AddressView>;
}

interface Server {
  readonly url: string;
  readonly key: string;
}

/** Le temps laissé aux notifications pour se taire : le départ ne les attend pas plus. */
const SILENCE_MS = 2000;

function postTo(server: Server): Post {
  return (path, body, token) =>
    window.fetch(`${server.url}${path}`, {
      method: "POST",
      headers: {
        apikey: server.key,
        "Content-Type": "application/json",
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
}

function tabLocks(): SessionLocks | undefined {
  const locks = (navigator as { locks?: LockManager }).locks;
  return locks === undefined
    ? undefined
    : { request: (name, run) => locks.request(name, () => run()) };
}

/** L'abonnement aux notifications de cette adresse, sans attendre un programme absent. */
async function pushHandle() {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const found = await registration?.pushManager.getSubscription();
  return found === null || found === undefined
    ? null
    : { endpoint: found.endpoint, unsubscribe: () => found.unsubscribe() };
}

/** Ne jamais rendre la main : la page s'en va. */
function never(): Promise<never> {
  return new Promise<never>(() => undefined);
}

function formerView(outcome: FormerOutcome): Promise<AddressBoot | null> {
  if (outcome.kind === "go") {
    window.location.replace(outcome.url);
    return never();
  }
  if (outcome.kind === "play") return Promise.resolve(null);
  const view: AddressView = outcome;
  // Réessayer, ici, c'est recharger : le déménagement gardé se relit.
  return Promise.resolve({
    view,
    retry: () => {
      window.location.reload();
      return never();
    },
  });
}

function homeView(outcome: HomeOutcome): AddressView | null {
  return outcome.kind === "none" ? null : outcome;
}

/**
 * Le déménagement, s'il y a lieu : `null` quand il n'y a rien à dire. À l'ancienne adresse,
 * sans partie ou après l'avoir confiée, la page part pour la nouvelle et ne rend jamais la main.
 */
export async function settleAddress(server: Server | null): Promise<AddressBoot | null> {
  const page = window.location;
  const at: PageLocation = {
    hostname: page.hostname,
    pathname: page.pathname,
    search: page.search,
    hash: page.hash,
  };
  const former = isFormerHost(at.hostname);
  const code = codeIn(at.hash, ARRIVAL_PARAM);
  if (server === null || (!former && code === null)) return null;
  // Le code ne reste pas dans l'adresse : ni dans l'historique, ni sur une capture d'écran.
  if (at.hash.includes(ARRIVAL_PARAM))
    window.history.replaceState(null, "", at.pathname + at.search);
  // Le retour d'un lien par courriel demandé à l'ancienne adresse s'y ouvre : la partie
  // déménagera à la visite suivante.
  if (former && isLinkReturn({ search: at.search, hash: at.hash })) return null;

  const move = await import("./game/newAddressMove");
  const post = postTo(server);
  const storage = window.localStorage;
  const locks = tabLocks();
  if (former) {
    const outcome = await move.leaveFormer({
      storage,
      post,
      locks,
      at,
      referrer: document.referrer,
      beforeLeave: (access) =>
        Promise.race([
          move.silencePush(pushHandle, post, access),
          new Promise<void>((resolve) => window.setTimeout(resolve, SILENCE_MS)),
        ]),
    });
    return formerView(outcome);
  }
  if (code === null) return null;
  const arrive = () => move.arriveHome({ storage, post, locks }, code);
  const view = homeView(await arrive());
  if (view === null) return null;
  return { view, retry: async () => homeView(await arrive()) ?? { kind: "moved" } };
}

/** À l'ancienne adresse, après un échec : le joueur relance lui-même le déménagement. */
export function moveAgain(): void {
  window.localStorage.setItem(STAY_KEY, "");
  window.location.reload();
}
