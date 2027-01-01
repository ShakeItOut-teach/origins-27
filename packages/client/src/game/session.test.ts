import { createPlayer, summarizeAbsence } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createApi } from "./api";
import type { ApiDeps } from "./api";
import { SessionLostError } from "./session";
import type { SessionLocks } from "./session";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const absence = summarizeAbsence(state, state);

/** Le stockage de l'appareil, partagé par tous les onglets ; il prévient les autres onglets. */
function sharedStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const watchers = new Set<(key: string | null) => void>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
      for (const watcher of watchers) watcher(key);
    },
    watch: (listener: (key: string | null) => void) => {
      watchers.add(listener);
      return () => watchers.delete(listener);
    },
  };
}

/** Un verrou partagé entre onglets, comme `navigator.locks` : une demande à la fois. */
function sharedLocks(): SessionLocks {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    request<T>(_name: string, run: () => Promise<T>): Promise<T> {
      const result = tail.then(run);
      tail = result.catch(() => undefined);
      return result;
    },
  };
}

/**
 * Un faux service des comptes, qui fait tourner les jetons comme Supabase : un jeton de
 * renouvellement déjà servi est refusé (400).
 */
function authServer(options: { live?: string | null; down?: "500" | "network" } = {}) {
  let n = 0;
  let live = options.live === undefined ? "R0" : options.live;
  let access: string | null = null;
  let down = options.down ?? null;
  const calls: string[] = [];
  /** Les jetons de renouvellement présentés, dans l'ordre. */
  const presented: unknown[] = [];
  const grant = (): [number, unknown] => {
    n += 1;
    live = `R${String(n)}`;
    access = `A${String(n)}`;
    return [200, { access_token: access, refresh_token: live }];
  };
  const reply = (path: string, token: string | null, body: unknown): [number, unknown] => {
    if (path.includes("/auth/v1/signup")) return grant();
    if (path.includes("grant_type=refresh_token")) {
      const asked: unknown =
        typeof body === "object" && body !== null ? Object.values(body)[0] : null;
      presented.push(asked);
      return asked === live ? grant() : [400, { error_code: "refresh_token_already_used" }];
    }
    if (path.includes("/auth/v1/otp")) return [200, {}];
    return token !== null && token === access ? [200, { state, absence }] : [401, {}];
  };
  const fetchLike: typeof fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = url.replace("https://serveur.test", "");
    calls.push(path);
    if (down === "network" && path.includes("/auth/"))
      return Promise.reject(new TypeError("réseau coupé"));
    if (down === "500" && path.includes("/auth/"))
      return Promise.resolve(new Response("{}", { status: 503 }));
    const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
    const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const [status, payload] = reply(path, token, body);
    return Promise.resolve(new Response(JSON.stringify(payload), { status }));
  };
  return {
    fetchLike,
    calls,
    signups: () => calls.filter((call) => call.includes("/auth/v1/signup")).length,
    refreshes: () => calls.filter((call) => call.includes("grant_type=refresh_token")).length,
    presented,
    /** Le jeton d'accès expire : le prochain appel devra renouveler. */
    expire: () => {
      access = null;
    },
    repair: () => {
      down = null;
    },
  };
}

type Storage = ReturnType<typeof sharedStorage>;

function tab(
  server: ReturnType<typeof authServer>,
  storage: Storage,
  extra: Partial<ApiDeps> = {},
) {
  return createApi({
    former: false,
    url: "https://serveur.test",
    key: "k",
    fetch: server.fetchLike,
    storage,
    now: () => 0,
    ...extra,
  });
}

/** Une session dont le jeton d'accès a expiré : il faudra la renouveler. */
const EXPIRED = { "o27.session.v1": JSON.stringify({ access: "expire", refresh: "R0" }) };

describe("deux onglets sur le même appareil", () => {
  it("deux createApi sur le même stockage : le second relit la session du premier, aucun compte n'est créé", async () => {
    const server = authServer();
    const storage = sharedStorage(EXPIRED);
    const first = tab(server, storage);
    const second = tab(server, storage);
    expect((await first.fetchState()).state.seed).toBe(5);
    expect((await second.fetchState()).state.seed).toBe(5);
    expect(server.signups()).toBe(0);
    expect(server.refreshes()).toBe(1);
    expect(storage.getItem("o27.session.v1")).toContain('"refresh":"R1"');
  });

  it("deux onglets qui renouvellent en même temps : un seul renouvellement, la même session", async () => {
    const server = authServer();
    const storage = sharedStorage(EXPIRED);
    const locks = sharedLocks();
    const first = tab(server, storage, { locks });
    const second = tab(server, storage, { locks });
    await Promise.all([first.fetchState(), second.fetchState()]);
    expect(server.refreshes()).toBe(1);
    expect(server.signups()).toBe(0);
  });

  it("refus sans session plus récente ailleurs : état « session perdue », aucun compte créé", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage);
    await expect(api.fetchState()).rejects.toThrow();
    expect(api.session.lost()).toBe(true);
    expect(server.signups()).toBe(0);
    expect(storage.getItem("o27.session.v1")).toContain('"refresh":"R0"');

    // On n'insiste pas avec un jeton que le serveur a refusé.
    await expect(api.fetchState()).rejects.toThrow();
    expect(server.refreshes()).toBe(1);
    expect(server.signups()).toBe(0);
  });

  it("session perdue : dix lectures d'état demandées, zéro requête envoyée", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage);
    await expect(api.fetchState()).rejects.toThrow();
    const before = server.calls.length;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await expect(api.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    }
    await expect(
      api.sendOrder("ordre-1", { type: "choosePigment", pigment: "madder" }),
    ).rejects.toBeInstanceOf(SessionLostError);
    expect(server.calls.length).toBe(before);
  });

  it("une session perdue se retrouve quand un autre onglet en range une neuve", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage, { watch: storage.watch });
    let heard = 0;
    api.session.subscribe(() => {
      heard += 1;
    });
    await expect(api.fetchState()).rejects.toThrow();
    expect(api.session.lost()).toBe(true);

    storage.setItem("o27.session.v1", JSON.stringify({ access: "B", refresh: "RB" }));
    expect(api.session.lost()).toBe(false);
    expect(heard).toBeGreaterThanOrEqual(2);
  });

  it("le joueur qui choisit de recommencer reçoit un compte neuf, au rechargement seulement", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage);
    await expect(api.fetchState()).rejects.toThrow();
    api.session.startOver();
    // Avant le rechargement de la page, rien ne part : pas de compte orphelin.
    const before = server.calls.length;
    await expect(api.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    expect(server.calls.length).toBe(before);
    // La page rechargée trouve un stockage vide : c'est une première visite.
    expect((await tab(server, storage).fetchState()).state.seed).toBe(5);
    expect(server.signups()).toBe(1);
  });

  it("session perdue avec une ancienne partie à amener : rien ne part", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage);
    await expect(api.fetchState()).rejects.toThrow();
    storage.setItem("o27.session.precedente", JSON.stringify({ access: "P", refresh: "RP" }));
    const before = server.calls.length;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(api.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    }
    expect(server.calls.length).toBe(before);
  });

  it("une session perdue peut demander le lien de sa partie par e-mail, sans jeton", async () => {
    const server = authServer({ live: "autre" });
    const storage = sharedStorage(EXPIRED);
    const api = tab(server, storage);
    await expect(api.fetchState()).rejects.toThrow();
    expect(await api.account.recover("ada@exemple.test", "https://jeu.test")).toBe("sent");
    expect(server.calls.at(-1)).toBe("/auth/v1/otp?redirect_to=https%3A%2F%2Fjeu.test");
    expect(server.signups()).toBe(0);
  });

  it("première visite : un seul compte, même si deux appels partent en même temps", async () => {
    const server = authServer({ live: null });
    const storage = sharedStorage();
    const api = tab(server, storage);
    await Promise.all([api.fetchState(), api.fetchState()]);
    expect(server.signups()).toBe(1);
  });

  it("première visite dans deux onglets à la fois : un seul compte", async () => {
    const server = authServer({ live: null });
    const storage = sharedStorage();
    const locks = sharedLocks();
    await Promise.all([
      tab(server, storage, { locks }).fetchState(),
      tab(server, storage, { locks }).fetchState(),
    ]);
    expect(server.signups()).toBe(1);
  });

  it.each(["500", "network"] as const)(
    "panne (%s) : on réessaie, sans compte neuf ni session perdue",
    async (down) => {
      const server = authServer({ down });
      const storage = sharedStorage(EXPIRED);
      const api = tab(server, storage);
      await expect(api.fetchState()).rejects.toThrow();
      expect(api.session.lost()).toBe(false);
      server.repair();
      expect((await api.fetchState()).state.seed).toBe(5);
      expect(server.signups()).toBe(0);
    },
  );
});

/** Un stockage plein : toute écriture de la session lève, comme `QuotaExceededError`. */
function fullStorage(initial: Record<string, string> = {}) {
  const storage = sharedStorage(initial);
  return {
    ...storage,
    setItem: (key: string) => {
      throw new DOMException(`stockage plein (${key})`, "QuotaExceededError");
    },
  };
}

describe("un stockage qui refuse d'écrire", () => {
  it("setItem lève : l'ancien jeton n'est jamais représenté, et le joueur n'est pas déclaré perdu", async () => {
    const server = authServer();
    const api = tab(server, fullStorage(EXPIRED));
    expect((await api.fetchState()).state.seed).toBe(5);
    server.expire();
    expect((await api.fetchState()).state.seed).toBe(5);
    expect((await api.fetchState()).state.seed).toBe(5);
    expect(server.presented).toEqual(["R0", "R1"]);
    expect(api.session.lost()).toBe(false);
    expect(server.signups()).toBe(0);
  });

  it("setItem lève à la première visite : un seul compte, gardé en mémoire", async () => {
    const server = authServer({ live: null });
    const api = tab(server, fullStorage());
    expect((await api.fetchState()).state.seed).toBe(5);
    expect((await api.fetchState()).state.seed).toBe(5);
    expect(api.session.lost()).toBe(false);
    expect(server.signups()).toBe(1);
  });
});
