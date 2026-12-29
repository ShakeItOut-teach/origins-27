import { describe, expect, it } from "vitest";
import { FILM_FILES } from "./game/arrivalFilm";
import { withPreload } from "./languagePreload";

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
const CACHE = /const CACHE = "([^"]+)";/.exec(SOURCE)?.[1] ?? "";

class Kept {
  readonly ok: boolean;
  readonly status: number;
  readonly body: string;
  readonly type: string;
  readonly headers = {
    get: (name: string): string | null =>
      name.toLowerCase() === "content-type" ? this.type : null,
  };
  constructor(body: string, type: string, status = 200) {
    this.body = body;
    this.type = type;
    this.status = status;
    this.ok = status === 200;
  }
  clone(): Kept {
    return new Kept(this.body, this.type, this.status);
  }
  text(): Promise<string> {
    return Promise.resolve(this.body);
  }
}
class Cut extends Kept {
  override clone(): Kept {
    return new Cut(this.body, this.type);
  }
  override text(): Promise<string> {
    return Promise.reject(new Error("coupée en route"));
  }
}
const html = (body: string) => new Kept(body, "text/html; charset=utf-8");
const js = (body: string) => new Kept(body, "application/javascript");
const css = (body: string) => new Kept(body, "text/css");
const binary = (body: string) => new Kept(body, "application/octet-stream");

type Key = string | { readonly url: string };
const href = (key: Key): string => new URL(typeof key === "string" ? key : key.url, ORIGIN).href;

class Shelf {
  readonly entries = new Map<string, Kept>();
  private reads = 0;
  open(): Promise<Shelf> {
    return Promise.resolve(this);
  }
  keys(): Promise<{ url: string }[]> {
    return Promise.resolve([...this.entries.keys()].map((url) => ({ url })));
  }
  match(key: Key): Promise<Kept | undefined> {
    this.reads += 1;
    if (this.reads > 100) return Promise.reject(new Error("la réserve est lue sans fin"));
    return Promise.resolve(this.entries.get(href(key)));
  }
  async put(key: Key, response: Kept): Promise<void> {
    await response.text();
    this.entries.set(href(key), response);
  }
  delete(key: Key): Promise<boolean> {
    return Promise.resolve(this.entries.delete(href(key)));
  }
}

class FullShelf extends Shelf {
  override put(): Promise<void> {
    return Promise.reject(new Error("réserve pleine"));
  }
}

class ShutShelf extends Shelf {
  override open(): Promise<Shelf> {
    return Promise.reject(new Error("réserve impossible à ouvrir"));
  }
}

class UnreadableShelf extends Shelf {
  override match(): Promise<Kept | undefined> {
    return Promise.reject(new Error("réserve impossible à lire"));
  }
}

interface Event {
  readonly request?: { readonly url: string; readonly method: string; readonly mode: string };
  waitUntil(work: Promise<unknown>): void;
  respondWith(answer: Promise<unknown>): void;
}

const MISSING = "une erreur de réseau";
type Network = (
  request: { readonly url: string; readonly cache?: string },
  how?: { readonly cache?: string },
) => Promise<Kept>;
const offline: Network = () => Promise.reject(new Error("hors connexion"));

function device(old: string, kept: Readonly<Record<string, Kept>>, network = offline) {
  const shelves = new Map<string, Shelf>();
  const shelf = new Shelf();
  for (const [path, response] of Object.entries(kept)) shelf.entries.set(href(path), response);
  shelves.set(old, shelf);
  const listeners = new Map<string, (event: Event) => void>();
  const claims: number[] = [];
  const context = {
    URL,
    self: {
      location: { origin: ORIGIN },
      addEventListener: (type: string, listener: (event: Event) => void) => {
        listeners.set(type, listener);
      },
      skipWaiting: () => undefined,
      clients: {
        claim: () => {
          claims.push(claims.length);
          return Promise.resolve();
        },
      },
    },
    caches: {
      keys: () => Promise.resolve([...shelves.keys()]),
      open: (name: string) => {
        const found = shelves.get(name) ?? new Shelf();
        shelves.set(name, found);
        return found.open();
      },
      delete: (name: string) => Promise.resolve(shelves.delete(name)),
    },
    fetch: network,
    Response: { error: () => MISSING },
  };
  runInNewContext(SOURCE, context);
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
  return { shelves, claims, dispatch };
}

const page = (path: string) => ({ url: `${ORIGIN}${path}`, method: "GET", mode: "navigate" });
const file = (path: string) => ({ url: `${ORIGIN}${path}`, method: "GET", mode: "no-cors" });
const bodyOf = async (answer: unknown) => ((await answer) as Kept | undefined)?.body;

describe("la réserve de l'appareil change de nom (sw.js, ADR 0155)", () => {
  const before = {
    "/": html('<script type="module" src="/assets/index-abc.js"></script>'),
    "/assets/index-abc.js": js(
      'const m=["assets/lazy-def.js","assets/page-ghi.css"];import(`./lazy-def.js`);import("./absent-jkl.js");import("./part-stu.js")',
    ),
    "/assets/lazy-def.js": js("le code chargé à la demande"),
    "/assets/part-stu.js": js('import{a}from"./index-abc.js"'),
    "/assets/page-ghi.css": css("@font-face{src:url(/assets/font-mno.woff2)}"),
    "/assets/font-mno.woff2": binary("la police"),
    "/assets/absent-jkl.js": html("la page que le site renvoie pour un fichier absent"),
    "/assets/vieux-xyz.js": js("le code d'une version passée"),
    "/icons/icon-192.png": binary("l'ancienne icône"),
  };

  it("le nom de la réserve est lu dans sw.js", () => {
    expect(CACHE).toMatch(/^o27-v\d+$/);
  });

  it("la page et les fichiers qu'elle cite, de proche en proche, passent ; rien d'autre", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect([...shelves.keys()]).toEqual([CACHE]);
    const kept = [...(shelves.get(CACHE)?.entries.keys() ?? [])].sort();
    expect(kept).toEqual(
      [
        "/",
        "/assets/font-mno.woff2",
        "/assets/index-abc.js",
        "/assets/lazy-def.js",
        "/assets/page-ghi.css",
        "/assets/part-stu.js",
      ].map((path) => `${ORIGIN}${path}`),
    );
  });

  it("le code d'une version passée, que la page ne cite plus, ne passe pas", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect(shelves.get(CACHE)?.entries.has(`${ORIGIN}/assets/vieux-xyz.js`)).toBe(false);
  });

  it("une page gardée sous /assets/ (un fichier absent) ne passe pas, même citée", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect(shelves.get(CACHE)?.entries.has(`${ORIGIN}/assets/absent-jkl.js`)).toBe(false);
  });

  it("hors connexion, après le changement de nom, le jeu s'ouvre encore", async () => {
    const { dispatch } = device("o27-v2", before);
    await dispatch("activate");
    expect(await bodyOf(dispatch("fetch", page("/")))).toBe(before["/"].body);
    expect(await bodyOf(dispatch("fetch", file("/assets/index-abc.js")))).toBe(
      before["/assets/index-abc.js"].body,
    );
    expect(await bodyOf(dispatch("fetch", file("/assets/lazy-def.js")))).toBe(
      "le code chargé à la demande",
    );
  });

  it("la langue du joueur, nommée par le script de la page, passe aussi", async () => {
    const files = { fr: "/assets/texts-fr-abc.js", en: "/assets/texts-en-def.js" };
    const { shelves, dispatch } = device("o27-v2", {
      "/": html(withPreload('<script type="module" src="/assets/index-abc.js"></script>', files)),
      "/assets/index-abc.js": js("jeu"),
      "/assets/texts-fr-abc.js": js("français"),
    });
    await dispatch("activate");
    const kept = [...(shelves.get(CACHE)?.entries.keys() ?? [])];
    expect(kept).toContain(`${ORIGIN}/assets/texts-fr-abc.js`);
    expect(kept).not.toContain(`${ORIGIN}/assets/texts-en-def.js`);
  });

  it("l'ancienne icône n'est jamais resservie : elle vient du réseau, la nouvelle", async () => {
    const { dispatch } = device("o27-v2", before);
    await dispatch("activate");
    await expect(dispatch("fetch", file("/icons/icon-192.png"))).rejects.toThrow("hors connexion");
  });

  it("ce que la nouvelle réserve a déjà n'est pas remplacé par l'ancien", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    shelves.set(CACHE, new Shelf());
    await shelves.get(CACHE)?.put("/", html("la page neuve"));
    await dispatch("activate");
    expect(await bodyOf(dispatch("fetch", page("/")))).toBe("la page neuve");
  });

  it("le film de l'arrivée va droit au réseau : ni gardé, ni servi en entier à qui en demande un bout", async () => {
    const { shelves, dispatch } = device("o27-v2", before);
    await dispatch("activate");
    for (const path of Object.values(FILM_FILES))
      expect(await dispatch("fetch", file(path))).toBeUndefined();
    const kept = [...(shelves.get(CACHE)?.entries.keys() ?? [])];
    expect(kept.filter((url) => url.includes("/film/"))).toEqual([]);
  });

  it("une recopie qui échoue (réserve pleine) efface quand même l'ancienne réserve", async () => {
    const { shelves, claims, dispatch } = device("o27-v2", before);
    shelves.set(CACHE, new FullShelf());
    await expect(dispatch("activate")).rejects.toThrow("réserve pleine");
    expect(shelves.has("o27-v2")).toBe(false);
    expect(claims.length).toBe(1);
  });
});

describe("le site rend sa page à la place d'un fichier absent (sw.js, F-21)", () => {
  const path = "/assets/texts-fr-abc.js";
  const url = `${ORIGIN}${path}`;
  const instead = html("la page du jeu");

  function site(kept: Readonly<Record<string, Kept>> = {}) {
    const online = { file: null as Kept | null };
    const browser = new Map<string, Kept>();
    const asked: (string | undefined)[] = [];
    const network: Network = (request, how) => {
      asked.push(how?.cache);
      const known =
        (how?.cache ?? request.cache) === "reload" ? undefined : browser.get(request.url);
      const answer = known ?? online.file ?? instead;
      browser.set(request.url, answer);
      return Promise.resolve(answer.clone());
    };
    return { online, asked, ...device(CACHE, kept, network) };
  }

  it("une page rendue à la place d'un fichier absent n'est pas gardée : le fichier revenu est servi", async () => {
    const { online, shelves, dispatch } = site();
    expect(await dispatch("fetch", file(path))).toBe(MISSING);
    expect(shelves.get(CACHE)?.entries.has(url)).toBe(false);
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
    expect(shelves.get(CACHE)?.entries.get(url)?.body).toBe("français");
  });

  it("une page déjà gardée sous /assets/ n'est pas resservie", async () => {
    const { online, shelves, dispatch } = site({ [path]: instead });
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
    expect(shelves.get(CACHE)?.entries.get(url)?.body).toBe("français");
  });

  it.each([429, 503])(
    "une page d'erreur %i de l'hébergeur n'est demandée qu'une fois et rendue telle quelle",
    async (status) => {
      const { online, asked, shelves, dispatch } = site();
      online.file = new Kept("en panne", "text/html", status);
      expect(await bodyOf(dispatch("fetch", file(path)))).toBe("en panne");
      expect(asked).toEqual([undefined]);
      expect(shelves.get(CACHE)?.entries.has(url)).toBe(false);
    },
  );

  it("un 404 est redemandé une fois sans le cache du navigateur, puis rendu tel quel", async () => {
    const { online, asked, shelves, dispatch } = site();
    online.file = new Kept("absent", "text/html", 404);
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("absent");
    expect(asked).toEqual([undefined, "reload"]);
    expect(shelves.get(CACHE)?.entries.has(url)).toBe(false);
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
    expect(shelves.get(CACHE)?.entries.get(url)?.body).toBe("français");
  });

  it("réserve pleine : un fichier téléchargé est servi quand même", async () => {
    const { online, shelves, dispatch } = site();
    shelves.set(CACHE, new FullShelf());
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
  });

  it("réserve pleine : la page neuve est servie, pas l'ancienne", async () => {
    const { online, shelves, dispatch } = site();
    const full = new FullShelf();
    full.entries.set(href("/"), html("la page passée"));
    shelves.set(CACHE, full);
    online.file = html("la page neuve");
    expect(await bodyOf(dispatch("fetch", page("/")))).toBe("la page neuve");
  });

  it("réserve impossible à ouvrir : la page du réseau est servie", async () => {
    const { online, shelves, dispatch } = site();
    shelves.set(CACHE, new ShutShelf());
    online.file = html("la page neuve");
    expect(await bodyOf(dispatch("fetch", page("/")))).toBe("la page neuve");
  });

  it("réserve impossible à ouvrir : un fichier du réseau est servi", async () => {
    const { online, shelves, dispatch } = site();
    shelves.set(CACHE, new ShutShelf());
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
  });

  it("réserve impossible à lire : un fichier du réseau est servi", async () => {
    const { online, shelves, dispatch } = site();
    shelves.set(CACHE, new UnreadableShelf());
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
  });

  it("une page coupée en route laisse la place à celle de la réserve", async () => {
    const { online, dispatch } = site({ "/": html("la page passée") });
    online.file = new Cut("la page neuve", "text/html");
    expect(await bodyOf(dispatch("fetch", page("/")))).toBe("la page passée");
  });

  it("un fichier redemandé en « reload » vient du réseau et remplace celui de la réserve ; coupé en route, l'ancien reste", async () => {
    const { online, dispatch } = site({ [path]: js("abî") });
    const again = { ...file(path), cache: "reload" };
    online.file = new Cut("français, à moitié", "application/javascript");
    await expect(dispatch("fetch", again).then(bodyOf)).rejects.toThrow("coupée en route");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("abî");
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", again))).toBe("français");
    online.file = js("un autre");
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
  });

  it("réserve pleine : un fichier abîmé redemandé en « reload » s'en va une fois le neuf arrivé entier, pas avant", async () => {
    const { online, shelves, dispatch } = site();
    const full = new FullShelf();
    full.entries.set(url, js("abî"));
    shelves.set(CACHE, full);
    const again = { ...file(path), cache: "reload" };
    for (const lost of [new Cut("français, à moitié", "application/javascript"), js("")]) {
      online.file = lost;
      await dispatch("fetch", again).catch(() => undefined);
      expect(full.entries.get(url)?.body).toBe("abî");
    }
    online.file = js("français");
    expect(await bodyOf(dispatch("fetch", again))).toBe("français");
    expect(full.entries.has(url)).toBe(false);
    expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
  });

  it("réserve pleine : un fichier sain redemandé en « reload » reste en réserve", async () => {
    const { online, shelves, dispatch } = site();
    const full = new FullShelf();
    full.entries.set(url, js("français"));
    shelves.set(CACHE, full);
    online.file = js("français");
    const again = { ...file(path), cache: "reload" };
    expect(await bodyOf(dispatch("fetch", again))).toBe("français");
    expect(full.entries.get(url)?.body).toBe("français");
  });

  it("un fichier présent est demandé une seule fois, puis vient de la réserve", async () => {
    const { online, asked, dispatch } = site();
    online.file = js("français");
    for (let visit = 0; visit < 2; visit += 1)
      expect(await bodyOf(dispatch("fetch", file(path)))).toBe("français");
    expect(asked).toEqual([undefined]);
  });
});
