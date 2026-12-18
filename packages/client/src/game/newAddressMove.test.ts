// Le déménagement vers la nouvelle adresse (ADR 0132), de bout en bout : deux stockages (un par
// adresse, comme dans un vrai navigateur) et un faux serveur qui fait tourner les jetons comme
// Supabase. Un jeton de renouvellement déjà servi, présenté de nouveau, fait tomber toute la
// session : chaque essai vérifie que cela n'arrive jamais.
import { describe, expect, it } from "vitest";
import { MOVE_KEY, STAY_KEY, readPending } from "./newAddress";
import type { PageLocation } from "./newAddress";
import { arriveHome, leaveFormer, silencePush } from "./newAddressMove";
import type { FormerDeps, HomeDeps } from "./newAddressMove";
import { SESSION_KEY, loadSession } from "./session";
import type { SessionLocks } from "./session";
import { SAVE_KEY } from "./store";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

interface User {
  readonly anonymous: boolean;
  readonly harvests: number;
  deleted: boolean;
}
interface Move {
  readonly user: string;
  readonly session: { readonly access: string; readonly refresh: string };
  state: "attente" | "parti" | "annule";
  by: string | null;
  expired: boolean;
}

/** Le faux serveur : comptes, jetons, déménagements. */
function server() {
  let n = 0;
  const users = new Map<string, User>();
  const refreshes = new Map<string, { readonly user: string; live: boolean }>();
  const accesses = new Map<string, { readonly user: string; expired: boolean }>();
  const moves = new Map<string, Move>();
  const s = {
    users,
    moves,
    /** Les jetons servis présentés de nouveau : la session entière tomberait. */
    reused: [] as string[],
    down: false,
    /** La prochaine réponse du jeu se perd en route, après avoir été traitée. */
    loseNextReply: false,
    calls: [] as string[],
  };
  const grant = (user: string) => {
    n += 1;
    accesses.set(`A${String(n)}`, { user, expired: false });
    refreshes.set(`R${String(n)}`, { user, live: true });
    return { access_token: `A${String(n)}`, refresh_token: `R${String(n)}` };
  };
  const addUser = (anonymous: boolean, harvests = 0) => {
    n += 1;
    const id = `u${String(n)}`;
    users.set(id, { anonymous, harvests, deleted: false });
    return id;
  };
  const refresh = (token: unknown): [number, unknown] => {
    const found = typeof token === "string" ? refreshes.get(token) : undefined;
    if (found === undefined) return [400, {}];
    if (!found.live) {
      s.reused.push(String(token));
      for (const other of refreshes.values()) if (other.user === found.user) other.live = false;
      return [400, {}];
    }
    found.live = false;
    return [200, grant(found.user)];
  };
  const disposable = (id: string) => {
    const user = users.get(id);
    return user !== undefined && user.anonymous && user.harvests === 0;
  };
  const take = (move: Move | undefined, caller: string): [number, unknown] => {
    if (move === undefined) return [200, { status: "unknown" }];
    if (move.state === "parti") {
      return move.by === caller && !move.expired
        ? [200, { status: "moved", session: move.session }]
        : [200, { status: "gone" }];
    }
    if (move.state === "annule") return [200, { status: "cancelled" }];
    if (move.expired) return ((move.state = "annule"), [200, { status: "expired" }]);
    if (move.user === caller) return ((move.state = "parti"), [200, { status: "same" }]);
    if (!disposable(caller)) return ((move.state = "annule"), [200, { status: "conflict" }]);
    move.state = "parti";
    move.by = caller;
    return [200, { status: "moved", session: move.session }];
  };
  const keep = (move: Move | undefined, caller: string): [number, unknown] => {
    if (move === undefined || move.user !== caller) return [200, { status: "unknown" }];
    if (move.state === "parti") return [200, { status: "gone" }];
    if (move.state === "attente" && !move.expired) return [200, { status: "waiting" }];
    move.state = "annule";
    return [200, { status: "kept" }];
  };
  const game = (route: string, body: Record<string, unknown>, caller: string, token: string) => {
    if (route === "supprimer") {
      const user = users.get(caller);
      if (user !== undefined) user.deleted = true;
      return [200, { deleted: true }] as [number, unknown];
    }
    if (route === "notifications") return [200, {}] as [number, unknown];
    if (typeof body.donner === "string") {
      for (const move of moves.values())
        if (move.user === caller && move.state === "attente") move.state = "annule";
      n += 1;
      const code = `code${String(n)}`.padEnd(43, "x");
      moves.set(code, {
        user: caller,
        session: { access: token, refresh: body.donner },
        state: "attente",
        by: null,
        expired: false,
      });
      return [200, { code }] as [number, unknown];
    }
    if (typeof body.prendre === "string") return take(moves.get(body.prendre), caller);
    return keep(moves.get(String(body.reprendre)), caller);
  };
  const answer = (path: string, body: unknown, token: string | null): [number, unknown] => {
    const fields =
      typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
    if (path === "/auth/v1/signup") return [200, grant(addUser(true))];
    if (path.startsWith("/auth/v1/token")) return refresh(fields.refresh_token);
    const access = token === null ? undefined : accesses.get(token);
    const user = access === undefined ? undefined : users.get(access.user);
    if (access === undefined || access.expired || user === undefined || user.deleted) {
      return [401, { error: "auth" }];
    }
    return game(path.replace("/functions/v1/jeu/", ""), fields, access.user, token ?? "");
  };
  const post = (path: string, body: unknown, token: string | null): Promise<Response> => {
    s.calls.push(path);
    if (s.down) return Promise.reject(new TypeError("réseau"));
    const [status, reply] = answer(path, body, token);
    if (s.loseNextReply && path.includes("/jeu/")) {
      s.loseNextReply = false;
      return Promise.reject(new TypeError("réponse perdue"));
    }
    return Promise.resolve(new Response(JSON.stringify(reply), { status }));
  };
  /** Un joueur qui a déjà une session ; `harvests` : ce qu'il a récolté. */
  const player = (anonymous = true, harvests = 0) => {
    const granted = grant(addUser(anonymous, harvests));
    return { access: granted.access_token, refresh: granted.refresh_token };
  };
  const expireAccess = (access: string) => {
    const found = accesses.get(access);
    if (found !== undefined) found.expired = true;
  };
  const userOf = (access: string) => accesses.get(access)?.user;
  return { ...s, state: s, post, player, expireAccess, userOf };
}

const FORMER: PageLocation = {
  hostname: "origins-27.pages.dev",
  pathname: "/",
  search: "",
  hash: "",
};

function former(
  srv: ReturnType<typeof server>,
  storage: ReturnType<typeof memory>,
  extra: Partial<FormerDeps> = {},
) {
  return { storage, post: srv.post, at: FORMER, referrer: "", ...extra };
}
function home(srv: ReturnType<typeof server>, storage: ReturnType<typeof memory>): HomeDeps {
  return { storage, post: srv.post };
}
const codeOf = (url: string) => /#demenagement=(.{43})$/.exec(url)?.[1] ?? "";

describe("à l'ancienne adresse, sans partie", () => {
  it("le visiteur part tout de suite, sans rien demander au serveur", async () => {
    const srv = server();
    const outcome = await leaveFormer({
      ...former(srv, memory()),
      at: { ...FORMER, pathname: "/decouvrir/", search: "?s=discord" },
    });
    expect(outcome).toEqual({ kind: "go", url: "https://origins27.com/decouvrir/?s=discord" });
    expect(srv.state.calls).toEqual([]);
  });
});

describe("le déménagement réussi", () => {
  it("la partie part avec un code, et la nouvelle adresse la reprend, sans rien perdre", async () => {
    const srv = server();
    const mine = srv.player();
    const me = srv.userOf(mine.access);
    const old = memory({ [SESSION_KEY]: JSON.stringify(mine) });
    const silenced: string[] = [];
    const left = await leaveFormer({
      ...former(srv, old),
      beforeLeave: (access) => {
        silenced.push(access);
        return Promise.reject(new Error("pas de notifications"));
      },
    });
    expect(left.kind).toBe("go");
    const url = left.kind === "go" ? left.url : "";
    expect(url).toMatch(/^https:\/\/origins27\.com\/#demenagement=[A-Za-z0-9_-]{43}$/);
    // L'ancienne adresse ne se sert plus de la session : elle l'a confiée.
    expect(old.getItem(SESSION_KEY)).toBe("");
    expect(readPending(old)?.code).toBe(codeOf(url));
    expect(silenced).toHaveLength(1);

    const fresh = memory({ [SAVE_KEY]: "{}" });
    expect(await arriveHome(home(srv, fresh), codeOf(url))).toEqual({ kind: "moved" });
    const moved = loadSession(fresh, SESSION_KEY);
    expect(moved === null ? null : srv.userOf(moved.access)).toBe(me);
    expect(fresh.getItem(SAVE_KEY)).toBeNull();
    // Le compte vide ouvert pour l'arrivée est supprimé ; le joueur garde le sien.
    expect(
      [...srv.users.entries()].filter(([, user]) => user.deleted).map(([id]) => id),
    ).not.toContain(me);
    expect([...srv.users.values()].filter((user) => user.deleted)).toHaveLength(1);
    // La session sert à la nouvelle adresse : elle se renouvelle sans rien faire tomber.
    expect(
      (
        await srv.post(
          "/auth/v1/token?grant_type=refresh_token",
          { refresh_token: moved?.refresh },
          null,
        )
      ).status,
    ).toBe(200);

    // De retour à l'ancienne adresse : le serveur dit que la partie est partie ; on la suit.
    expect(await leaveFormer(former(srv, old))).toEqual({
      kind: "go",
      url: "https://origins27.com/",
    });
    expect(old.getItem(MOVE_KEY)).toBe("");
    expect(await leaveFormer(former(srv, old))).toEqual({
      kind: "go",
      url: "https://origins27.com/",
    });
    expect(srv.state.reused).toEqual([]);
  });

  it("une réponse perdue en route se redemande : la même session revient", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    const left = await leaveFormer(former(srv, old));
    const code = codeOf(left.kind === "go" ? left.url : "");
    const fresh = memory();
    srv.state.loseNextReply = true;
    expect(await arriveHome(home(srv, fresh), code)).toEqual({
      kind: "failed",
      reason: "network",
      back: null,
    });
    expect(await arriveHome(home(srv, fresh), code)).toEqual({ kind: "moved" });
    expect(srv.state.reused).toEqual([]);
  });

  it("déjà sur le même compte des deux côtés : rien à faire, rien de supprimé", async () => {
    const srv = server();
    const mine = srv.player(false);
    const old = memory({ [SESSION_KEY]: JSON.stringify(mine) });
    const left = await leaveFormer(former(srv, old));
    const moves = [...srv.moves.values()];
    const fresh = memory({ [SESSION_KEY]: JSON.stringify(moves[0]?.session) });
    expect(await arriveHome(home(srv, fresh), codeOf(left.kind === "go" ? left.url : ""))).toEqual({
      kind: "moved",
    });
    expect([...srv.users.values()].some((user) => user.deleted)).toBe(false);
  });

  it("un autre onglet de l'ancienne adresse, pendant le départ, suit le même code", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    const left = await leaveFormer(former(srv, old));
    const again = await leaveFormer(former(srv, old));
    expect(again).toEqual(left);
    expect(readPending(old)).not.toBeNull();
  });

  it("un seul onglet à la fois touche à la session", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    const asked: string[] = [];
    const locks: SessionLocks = {
      request: (name, run) => {
        asked.push(name);
        return run();
      },
    };
    expect((await leaveFormer({ ...former(srv, old), locks })).kind).toBe("go");
    expect(asked).toEqual(["o27.session"]);
  });
});

describe("le déménagement qui échoue : la partie reste à l'ancienne adresse", () => {
  it("code périmé : la fenêtre ramène à l'ancienne adresse, qui reprend sa partie", async () => {
    const srv = server();
    const mine = srv.player();
    const old = memory({ [SESSION_KEY]: JSON.stringify(mine) });
    const left = await leaveFormer(former(srv, old));
    const code = codeOf(left.kind === "go" ? left.url : "");
    const move = srv.moves.get(code);
    if (move !== undefined) move.expired = true;
    const arrived = await arriveHome(home(srv, memory()), code);
    expect(arrived).toEqual({
      kind: "failed",
      reason: "expired",
      back: `https://origins-27.pages.dev/#demenagement-annule=${code}`,
    });
    // Rejouer le code ne sert à rien.
    expect((await arriveHome(home(srv, memory()), code)).kind).toBe("failed");

    const back = await leaveFormer({
      ...former(srv, old),
      at: { ...FORMER, hash: `#demenagement-annule=${code}` },
    });
    expect(back).toEqual({ kind: "stay" });
    const kept = loadSession(old, SESSION_KEY);
    expect(kept === null ? null : srv.userOf(kept.access)).toBe(srv.userOf(mine.access));
    expect(old.getItem(STAY_KEY)).toBe("1");
    // La partie reste ici : on ne relance pas le déménagement tout seul.
    expect(await leaveFormer(former(srv, old))).toEqual({ kind: "stay" });
    expect(
      (
        await srv.post(
          "/auth/v1/token?grant_type=refresh_token",
          { refresh_token: kept?.refresh },
          null,
        )
      ).status,
    ).toBe(200);
    expect(srv.state.reused).toEqual([]);
  });

  it("une vraie partie déjà ouverte à la nouvelle adresse n'est jamais écrasée", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    const left = await leaveFormer(former(srv, old));
    const code = codeOf(left.kind === "go" ? left.url : "");
    const there = srv.player(true, 12);
    const fresh = memory({ [SESSION_KEY]: JSON.stringify(there) });
    expect(await arriveHome(home(srv, fresh), code)).toMatchObject({
      kind: "failed",
      reason: "conflict",
    });
    expect(loadSession(fresh, SESSION_KEY)).toEqual(there);
    // L'ancienne adresse, revenue avec son jeton encore valable : le serveur dit « gardée ».
    expect(await leaveFormer(former(srv, old))).toEqual({ kind: "stay" });
    expect([...srv.users.values()].some((user) => user.deleted)).toBe(false);
    expect(srv.state.reused).toEqual([]);
  });

  it("le jeton confié a expiré : sans le code annulé rapporté, on ne reprend rien ici", async () => {
    const srv = server();
    const mine = srv.player();
    const old = memory({ [SESSION_KEY]: JSON.stringify(mine) });
    const left = await leaveFormer(former(srv, old));
    const code = codeOf(left.kind === "go" ? left.url : "");
    const pending = readPending(old);
    srv.expireAccess(pending?.session.access ?? "");
    // Un lien piégé qui porte un autre code ne fait rien reprendre.
    const tricked = await leaveFormer({
      ...former(srv, old),
      at: { ...FORMER, hash: `#demenagement-annule=${"z".repeat(43)}` },
    });
    expect(tricked).toEqual({ kind: "go", url: `https://origins27.com/#demenagement=${code}` });
    expect(readPending(old)?.code).toBe(code);
    // La nouvelle adresse pose la question au serveur, avec ce code.
    expect((await arriveHome(home(srv, memory()), code)).kind).toBe("moved");
    expect(srv.state.reused).toEqual([]);
  });

  it("le serveur ne donne pas de code : on reste, la session est intacte, on réessaiera", async () => {
    const srv = server();
    const mine = srv.player();
    const old = memory({ [SESSION_KEY]: JSON.stringify(mine) });
    const post: typeof srv.post = (path, body, token) =>
      path.includes("demenagement")
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : srv.post(path, body, token);
    expect(await leaveFormer({ ...former(srv, old), post })).toEqual({ kind: "stay" });
    expect(old.getItem(MOVE_KEY)).toBeNull();
    const kept = loadSession(old, SESSION_KEY);
    expect(
      (
        await srv.post(
          "/auth/v1/token?grant_type=refresh_token",
          { refresh_token: kept?.refresh },
          null,
        )
      ).status,
    ).toBe(200);
    // Sans drapeau « reste » : la prochaine visite réessaie toute seule.
    expect(old.getItem(STAY_KEY)).toBeNull();
  });

  it("une session refusée : le jeu s'ouvre ici et le dit lui-même", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify({ access: "X", refresh: "inconnu" }) });
    expect(await leaveFormer(former(srv, old))).toEqual({ kind: "play" });
  });

  it("pas de réseau à l'ancienne adresse : on reste, ou on attend de savoir", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    srv.state.down = true;
    expect(await leaveFormer(former(srv, old))).toEqual({ kind: "stay" });
    srv.state.down = false;
    await leaveFormer(former(srv, old));
    srv.state.down = true;
    expect(await leaveFormer(former(srv, old))).toEqual({ kind: "unreachable" });
  });

  it("pas de réseau à l'arrivée : on propose de réessayer, puis ça marche", async () => {
    const srv = server();
    const old = memory({ [SESSION_KEY]: JSON.stringify(srv.player()) });
    const left = await leaveFormer(former(srv, old));
    const code = codeOf(left.kind === "go" ? left.url : "");
    const fresh = memory();
    srv.state.down = true;
    expect(await arriveHome(home(srv, fresh), code)).toEqual({
      kind: "failed",
      reason: "network",
      back: null,
    });
    srv.state.down = false;
    expect(await arriveHome(home(srv, fresh), code)).toEqual({ kind: "moved" });
  });

  it("un code inconnu ou déjà pris par un autre : rien, le jeu s'ouvre normalement", async () => {
    const srv = server();
    expect(await arriveHome(home(srv, memory()), "q".repeat(43))).toEqual({ kind: "none" });
  });
});

describe("les notifications de l'ancienne adresse se taisent avant le départ", () => {
  it("chez le serveur, puis chez le navigateur ; sans abonnement, rien", async () => {
    const sent: unknown[] = [];
    const post = (path: string, body: unknown, token: string | null) => {
      sent.push([path, body, token]);
      return Promise.resolve(new Response("{}"));
    };
    let unsubscribed = 0;
    const handle = {
      endpoint: "https://fcm.googleapis.com/fcm/send/x",
      unsubscribe: () => {
        unsubscribed += 1;
        return Promise.resolve(true);
      },
    };
    await silencePush(() => Promise.resolve(handle), post, "A1");
    expect(sent).toEqual([
      [
        "/functions/v1/jeu/notifications",
        { action: "unsubscribe", endpoint: handle.endpoint },
        "A1",
      ],
    ]);
    expect(unsubscribed).toBe(1);
    await silencePush(() => Promise.resolve(null), post, "A1");
    expect(sent).toHaveLength(1);
  });
});
