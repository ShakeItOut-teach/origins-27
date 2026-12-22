// Le petit programme qui garde le jeu en réserve (`public/sw.js`, ADR 0013) : quand la réserve
// change de nom (une icône refaite, ADR 0155), le jeu gardé sur l'appareil reste, pour s'ouvrir
// sans réseau ; seules les anciennes icônes partent. Le programme tourne ici dans un faux
// navigateur : ses réserves sont des tableaux, et le réseau est coupé.
import { describe, expect, it } from "vitest";

const node = (
  globalThis as unknown as {
    readonly process: { readonly getBuiltinModule: (name: string) => unknown };
  }
).process;
const { readFileSync } = node.getBuiltinModule("node:fs") as {
  readonly readFileSync: (url: URL, encoding: "utf8") => string;
};
const { runInNewContext } = node.getBuiltinModule("node:vm") as {
  readonly runInNewContext: (code: string, context: object) => unknown;
};

const SOURCE = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const ORIGIN = "https://origins27.com";
/** Le nom de la réserve, tel qu'il est écrit dans `sw.js`. */
const CACHE = /const CACHE = "([^"]+)";/.exec(SOURCE)?.[1] ?? "";

interface Kept {
  readonly body: string;
}
type Key = string | { readonly url: string };
const href = (key: Key): string => new URL(typeof key === "string" ? key : key.url, ORIGIN).href;

/** Une réserve du faux navigateur : une adresse, une réponse. */
class Shelf {
  readonly entries = new Map<string, Kept>();
  keys(): Promise<{ url: string }[]> {
    return Promise.resolve([...this.entries.keys()].map((url) => ({ url })));
  }
  match(key: Key): Promise<Kept | undefined> {
    return Promise.resolve(this.entries.get(href(key)));
  }
  put(key: Key, response: Kept): Promise<void> {
    this.entries.set(href(key), response);
    return Promise.resolve();
  }
}

interface Event {
  readonly request?: { readonly url: string; readonly method: string; readonly mode: string };
  waitUntil(work: Promise<unknown>): void;
  respondWith(answer: Promise<unknown>): void;
}

/** Un appareil qui a déjà le jeu, gardé sous `old`, et qui reçoit la nouvelle version de `sw.js`. */
function device(old: string, kept: Readonly<Record<string, string>>) {
  const shelves = new Map<string, Shelf>();
  const shelf = new Shelf();
  for (const [path, body] of Object.entries(kept)) shelf.entries.set(href(path), { body });
  shelves.set(old, shelf);
  const listeners = new Map<string, (event: Event) => void>();
  const context = {
    URL,
    self: {
      location: { origin: ORIGIN },
      addEventListener: (type: string, listener: (event: Event) => void) => {
        listeners.set(type, listener);
      },
      skipWaiting: () => undefined,
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      keys: () => Promise.resolve([...shelves.keys()]),
      open: (name: string) => {
        const found = shelves.get(name) ?? new Shelf();
        shelves.set(name, found);
        return Promise.resolve(found);
      },
      delete: (name: string) => Promise.resolve(shelves.delete(name)),
    },
    // Le réseau est coupé.
    fetch: () => Promise.reject(new Error("hors connexion")),
  };
  runInNewContext(SOURCE, context);
  /** Lance un évènement du programme et attend ce qu'il a promis. */
  async function dispatch(type: string, request?: Event["request"]): Promise<unknown> {
    const work: Promise<unknown>[] = [];
    let answer: Promise<unknown> | undefined;
    listeners.get(type)?.({
      ...(request === undefined ? {} : { request }),
      waitUntil: (promise) => work.push(promise),
      respondWith: (promise) => {
        answer = promise;
      },
    });
    await Promise.all(work);
    return answer;
  }
  return { shelves, dispatch };
}

const page = (path: string) => ({ url: `${ORIGIN}${path}`, method: "GET", mode: "navigate" });
const file = (path: string) => ({ url: `${ORIGIN}${path}`, method: "GET", mode: "no-cors" });

describe("la réserve de l'appareil change de nom (sw.js, ADR 0155)", () => {
  const before = {
    "/": "la page du jeu",
    "/assets/index-abc.js": "le code du jeu",
    "/icons/icon-192.png": "l'ancienne icône",
  };

  it("le nom de la réserve est lu dans sw.js", () => {
    expect(CACHE).toMatch(/^o27-v\d+$/);
  });

  it("le jeu gardé passe dans la nouvelle réserve ; l'ancienne icône, non", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect([...shelves.keys()]).toEqual([CACHE]);
    const kept = [...(shelves.get(CACHE)?.entries.keys() ?? [])].sort();
    expect(kept).toEqual([`${ORIGIN}/`, `${ORIGIN}/assets/index-abc.js`]);
  });

  it("hors connexion, après le changement de nom, le jeu s'ouvre encore", async () => {
    const { dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect(await dispatch("fetch", page("/"))).toEqual({ body: "la page du jeu" });
    expect(await dispatch("fetch", file("/assets/index-abc.js"))).toEqual({
      body: "le code du jeu",
    });
  });

  it("l'ancienne icône n'est jamais resservie : elle vient du réseau, la nouvelle", async () => {
    const { dispatch } = device("o27-v2", before);
    await dispatch("activate");
    await expect(dispatch("fetch", file("/icons/icon-192.png"))).rejects.toThrow("hors connexion");
  });

  it("ce que la nouvelle réserve a déjà n'est pas remplacé par l'ancien", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    shelves.set(CACHE, new Shelf());
    await shelves.get(CACHE)?.put("/", { body: "la page neuve" });
    await dispatch("activate");
    expect(await dispatch("fetch", page("/"))).toEqual({ body: "la page neuve" });
  });
});
