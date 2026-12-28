/**
 * Un monde d'essai pour le déménagement vers la nouvelle adresse (ADR 0132) : le faux serveur
 * de `addressServer.fixture.ts` ; un stockage et un verrou par adresse, comme dans un vrai
 * navigateur ; des onglets qui chargent une page et suivent ses départs ; une horloge qui
 * avance à la demande et déclenche les minuteries échues.
 */
import { settleAddress } from "../addressBoot";
import type { AddressBoot, Browser } from "../addressBoot";
import { SERVER, createServer } from "./addressServer.fixture";
import { deviceCrypto } from "./newAddress";
import type { PushHandle } from "./newAddressMove";
import type { SessionLocks } from "./session";

export { SERVER, urlOf } from "./addressServer.fixture";

const { digest, secret } = deviceCrypto(globalThis.crypto);

/** Un stockage en mémoire, comme `localStorage`. */
export function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    get length() {
      return items.size;
    },
    clear: () => {
      items.clear();
    },
    key: (index: number) => [...items.keys()][index] ?? null,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

/** Un verrou d'onglets comme `navigator.locks` : un seul à la fois par nom, dans l'ordre. */
export function mutex(): SessionLocks & { readonly asked: string[] } {
  const tails = new Map<string, Promise<unknown>>();
  const asked: string[] = [];
  return {
    asked,
    request: <T>(name: string, run: () => Promise<T>): Promise<T> => {
      asked.push(name);
      const before = tails.get(name) ?? Promise.resolve();
      const result = before.then(run, run);
      tails.set(
        name,
        result.catch(() => undefined),
      );
      return result;
    },
  };
}

/** Ce qu'une page a fait : partir ailleurs, se recharger, ou s'ouvrir (avec ou sans fenêtre). */
export type Visit =
  | { readonly kind: "went"; readonly url: string }
  | { readonly kind: "reloaded" }
  | { readonly kind: "opened"; readonly boot: AddressBoot | null };

/** Ce que partagent les onglets du monde. */
interface Shared {
  readonly clock: { now: number };
  readonly server: ReturnType<typeof createServer>;
  readonly storages: Map<string, ReturnType<typeof memory>>;
  readonly locks: Map<string, ReturnType<typeof mutex>>;
  readonly timers: { readonly at: number; readonly run: () => void }[];
  readonly pushes: Map<string, PushHandle | null>;
  readonly events: string[];
}

function storageIn(world: Shared, host: string) {
  const found = world.storages.get(host) ?? memory();
  world.storages.set(host, found);
  return found;
}

function locksIn(world: Shared, host: string) {
  const found = world.locks.get(host) ?? mutex();
  world.locks.set(host, found);
  return found;
}

/** Un onglet qui charge `address` ; `overrides` remplace une partie du navigateur. */
function openTab(world: Shared, address: string, referrer: string, overrides: Partial<Browser>) {
  const url = new URL(address);
  let resolveLeft: (visit: Visit) => void = () => undefined;
  const left = new Promise<Visit>((resolve) => {
    resolveLeft = resolve;
  });
  const { hostname, pathname, search, hash } = url;
  let shown = hash;
  const browser: Browser = {
    location: { hostname, pathname, search, hash },
    referrer,
    storage: () => storageIn(world, hostname),
    locks: locksIn(world, hostname),
    fetch: (input, init) => {
      world.events.push("fetch");
      return world.server.fetch(input, init);
    },
    eraseHash: () => {
      world.events.push("eraseHash");
      shown = "";
    },
    restoreHash: () => {
      world.events.push("restoreHash");
      shown = hash;
    },
    go: (to) => {
      resolveLeft({ kind: "went", url: to });
    },
    reload: () => {
      resolveLeft({ kind: "reloaded" });
    },
    now: () => world.clock.now,
    later: (run, ms) => world.timers.push({ at: world.clock.now + ms, run }) && undefined,
    push: () => Promise.resolve(world.pushes.get(hostname) ?? null),
    digest,
    secret,
    wait: () => world.events.push("wait") && undefined,
    ...overrides,
  };
  return { browser, left, url: () => `${url.origin}${pathname}${search}${shown}` };
}

/** Le monde : un serveur, une horloge, et un stockage et un verrou par adresse. */
export function createWorld() {
  const clock = { now: Date.UTC(2027, 0, 3) };
  const world: Shared = {
    clock,
    server: createServer(() => clock.now),
    storages: new Map(),
    locks: new Map(),
    timers: [],
    pushes: new Map(),
    events: [],
  };
  const tab = (address: string, referrer = "", overrides: Partial<Browser> = {}) =>
    openTab(world, address, referrer, overrides);
  /** Charger une page jusqu'à ce qu'elle parte ou s'ouvre. */
  const visit = async (address: string, referrer = "", overrides: Partial<Browser> = {}) => {
    const { browser, left } = tab(address, referrer, overrides);
    const opened = settleAddress(SERVER, browser).then((boot): Visit => ({ kind: "opened", boot }));
    return Promise.race([opened, left]);
  };
  /** Suivre les départs d'une page à l'autre, comme le navigateur, jusqu'à ce qu'une s'ouvre. */
  const travel = async (address: string, referrer = "") => {
    const trail = [address];
    let last = await visit(address, referrer);
    while (last.kind === "went" && trail.length < 10) {
      trail.push(last.url);
      last = await visit(last.url, trail.at(-2) ?? "");
    }
    return { trail, last };
  };
  return {
    clock,
    server: world.server,
    events: world.events,
    pushes: world.pushes,
    storageOf: (host: string) => storageIn(world, host),
    locksOf: (host: string) => locksIn(world, host),
    tab,
    visit,
    travel,
    /** Avancer l'horloge et déclencher les minuteries échues. */
    advance: (ms: number) => {
      clock.now += ms;
      for (const timer of world.timers.filter((one) => one.at <= clock.now)) {
        world.timers.splice(world.timers.indexOf(timer), 1);
        timer.run();
      }
    },
  };
}
