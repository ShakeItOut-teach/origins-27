// Le déménagement vers la nouvelle adresse (ADR 0132), de bout en bout : les pages des deux
// adresses se chargent l'une l'autre comme dans un vrai navigateur (`addressWorld.fixture.ts`),
// devant un faux serveur qui fait tourner les jetons comme Supabase. Chaque essai vérifie
// qu'aucun jeton de renouvellement n'est jamais présenté deux fois.
import { describe, expect, it } from "vitest";
import { moveAgain } from "../addressBoot";
import { createWorld, memory, urlOf } from "./addressWorld.fixture";
import type { Visit } from "./addressWorld.fixture";
import {
  ARRIVAL_KEY,
  DEPART_KEY,
  MOVE_KEY,
  STAY_KEY,
  deviceCrypto,
  readArrival,
  readPending,
  writeArrival,
} from "./newAddress";
import { returnHome } from "./newAddressArrive";
import { leaveFormer, silencePush } from "./newAddressMove";
import { KEPT_KEY, createKeptGames } from "./keptGames";
import { PREVIOUS_KEY, SESSION_KEY, loadSession } from "./session";
import { SAVE_KEY } from "./store";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const MINUTE = 60_000;

function viewOf(visit: Visit) {
  return visit.kind === "opened" ? (visit.boot?.view ?? null) : visit;
}

/** Un joueur qui a une partie à l'ancienne adresse. */
function withGame(world = createWorld()) {
  const mine = world.server.player();
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(mine));
  return { world, mine, me: world.server.userOf(mine.access) };
}

function keptAt(world: ReturnType<typeof createWorld>, host: string) {
  const storage = world.storageOf(host);
  return createKeptGames({
    storage,
    post: (path, body, token) =>
      world.server.fetch(`https://jeu.test${path}`, {
        body: JSON.stringify(body),
        headers: token === null ? {} : { Authorization: `Bearer ${token}` },
      }),
    now: () => world.clock.now,
    held: () => loadSession(storage, SESSION_KEY),
    former: false,
    locks: world.locksOf(host),
  });
}

/** Le code parti de l'ancienne adresse, lu dans l'adresse d'arrivée. */
const codeIn = (url: string) => /#demenagement=([A-Za-z0-9_-]{43})$/.exec(url)?.[1] ?? "";

/** Aller de l'ancienne adresse jusqu'à l'adresse d'arrivée, sans la charger. */
async function departFrom(world: ReturnType<typeof createWorld>, page = `https://${OLD}/`) {
  const asked = await world.visit(page);
  if (asked.kind !== "went") throw new Error("pas de départ");
  const device = await world.visit(asked.url, page);
  if (device.kind !== "went") throw new Error("pas d'empreinte");
  const code = await world.visit(device.url, asked.url);
  if (code.kind !== "went") throw new Error("pas de code");
  return { asked: asked.url, device: device.url, arrival: code.url, code: codeIn(code.url) };
}

describe("à l'ancienne adresse, sans partie", () => {
  it("le visiteur part tout de suite pour la même page, sans rien demander au serveur", async () => {
    const world = createWorld();
    expect(await world.visit(`https://${OLD}/decouvrir/?s=discord`)).toEqual({
      kind: "went",
      url: "https://origins27.com/decouvrir/?s=discord",
    });
    expect(world.server.state.calls).toEqual([]);
    expect(world.storageOf(OLD).items.size).toBe(0);
  });

  it("le site qui l'a amené part avec lui, en ?s=", async () => {
    const world = createWorld();
    const went = await world.visit(`https://${OLD}/`, "https://www.google.com/search?q=o27");
    expect(went).toMatchObject({ kind: "went" });
    expect(went.kind === "went" && new URL(went.url).searchParams.get("s")).toBeTruthy();
  });
});

describe("le déménagement réussi", () => {
  it("la partie suit, page par page, sans rien perdre ni rien laisser dans les adresses", async () => {
    const { world, me } = withGame();
    world.storageOf(NEW).setItem(SAVE_KEY, "{}");
    world.pushes.set(OLD, {
      endpoint: "https://push.test/ancien",
      unsubscribe: () => Promise.resolve(true),
    });
    const { trail, last } = await world.travel(`https://${OLD}/?s=discord`);
    expect(trail).toHaveLength(4);
    expect(trail[1]).toBe(`https://${NEW}/#demenagement-depuis=${OLD}`);
    expect(trail[2]).toMatch(
      /^https:\/\/origins-27\.pages\.dev\/#demenagement-appareil=[\w-]{43}$/,
    );
    expect(trail[3]).toMatch(/^https:\/\/origins27\.com\/\?s=discord#demenagement=[\w-]{43}$/);
    expect(viewOf(last)).toEqual({ kind: "moved" });

    const fresh = world.storageOf(NEW);
    const moved = loadSession(fresh, SESSION_KEY);
    expect(moved === null ? null : world.server.userOf(moved.access)).toBe(me);
    expect(fresh.getItem(SAVE_KEY)).toBeNull();
    expect(readArrival(fresh)).toBeNull();
    // L'ancienne adresse a oublié la session ; ses notifications se sont tues avant le départ.
    expect(world.storageOf(OLD).getItem(SESSION_KEY)).toBe("");
    expect(world.server.state.calls.map((call) => call.path)).toContain(
      "/functions/v1/jeu/notifications",
    );
    // Le compte vide ouvert pour l'arrivée est supprimé ; le joueur garde le sien.
    const deleted = [...world.server.users].filter(([, user]) => user.deleted).map(([id]) => id);
    expect(deleted).toHaveLength(1);
    expect(deleted).not.toContain(me);
    expect(await world.server.renews(moved?.refresh)).toBe(200);

    // De retour à l'ancienne adresse : la partie est partie, on la suit (même page).
    expect(await world.visit(`https://${OLD}/`)).toEqual({
      kind: "went",
      url: `https://${NEW}/?s=discord`,
    });
    expect(world.storageOf(OLD).getItem(MOVE_KEY)).toBe("");
    // Et la nouvelle adresse, rechargée, s'ouvre sans rien dire.
    expect(await world.visit(`https://${NEW}/`)).toEqual({ kind: "opened", boot: null });
    expect(world.server.state.reused).toEqual([]);
  });

  it("réponse perdue, puis rechargement, puis 6 minutes : la partie arrive quand même", async () => {
    const { world, me } = withGame();
    const { arrival, code } = await departFrom(world);
    world.server.state.loseNextReply = true;
    expect(viewOf(await world.visit(arrival))).toEqual({
      kind: "failed",
      reason: "network",
      back: null,
    });
    // Le code est gardé sur l'appareil jusqu'à une issue sûre.
    expect(readArrival(world.storageOf(NEW))?.code).toBe(code);
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    const moved = loadSession(world.storageOf(NEW), SESSION_KEY);
    expect(moved === null ? null : world.server.userOf(moved.access)).toBe(me);
    expect(readArrival(world.storageOf(NEW))).toBeNull();
    expect(await world.server.renews(moved?.refresh)).toBe(200);
    expect(world.server.state.reused).toEqual([]);
  });

  it("déjà sur le même compte des deux côtés : rien à faire, rien de supprimé", async () => {
    const { world, mine } = withGame();
    const { asked } = await departFrom(world);
    expect(asked).toContain("demenagement-depuis");
    // Le même joueur s'était déjà ouvert la nouvelle adresse avec la même session.
    const pending = readPending(world.storageOf(OLD));
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(pending?.session ?? mine));
    expect(
      viewOf(await world.visit(`https://${NEW}/#demenagement=${pending?.code ?? ""}`)),
    ).toEqual({ kind: "moved" });
    expect([...world.server.users.values()].some((user) => user.deleted)).toBe(false);
  });
});

describe("le secret de l'appareil d'arrivée", () => {
  it("il reste sur l'appareil : seule son empreinte voyage, et il resert au même appareil", async () => {
    const { world } = withGame();
    const { device } = await departFrom(world);
    const secret = readArrival(world.storageOf(NEW))?.device ?? "";
    expect(secret).toMatch(/^[\w-]{43}$/);
    expect(device).not.toContain(secret);
    expect(device).toContain(await deviceCrypto(globalThis.crypto).digest(secret));
    expect(JSON.stringify(world.storageOf(OLD).items.get(MOVE_KEY))).not.toContain(secret);
    // Demandé deux fois (deux onglets) : le même secret, donc la même empreinte.
    const again = await world.visit(`https://${NEW}/#demenagement-depuis=${OLD}`);
    expect(again).toEqual({ kind: "went", url: device });
    expect(world.storageOf(NEW).items.get(ARRIVAL_KEY)).toContain(secret);
  });
});

describe("deux onglets en même temps", () => {
  it("deux onglets de l'ancienne adresse, revenus ensemble : un seul code, le même pour les deux", async () => {
    const { world } = withGame();
    const asked = await world.visit(`https://${OLD}/`);
    const device = asked.kind === "went" ? await world.visit(asked.url) : asked;
    const url = device.kind === "went" ? device.url : "";
    const [one, two] = await Promise.all([world.visit(url), world.visit(url)]);
    expect(one).toMatchObject({ kind: "went" });
    expect(two).toEqual(one);
    const given = world.server.state.calls.filter(
      (call) => typeof call.body === "object" && call.body !== null && "donner" in call.body,
    );
    expect(given).toHaveLength(1);
    expect(world.locksOf(OLD).asked).toEqual(["o27.session", "o27.session", "o27.session"]);
    expect(readPending(world.storageOf(OLD))?.code).toBe(
      codeIn(one.kind === "went" ? one.url : ""),
    );
  });

  it("deux appels simultanés de l'ancienne adresse ne s'effacent pas l'un l'autre", async () => {
    const { world } = withGame();
    const { arrival, code } = await departFrom(world);
    const storage = world.storageOf(OLD);
    const deps = {
      storage,
      post: (path: string, body: unknown, token: string | null) =>
        world.server.fetch(`https://jeu.test${path}`, {
          body: JSON.stringify(body),
          headers: token === null ? {} : { Authorization: `Bearer ${token}` },
        }),
      locks: world.locksOf(OLD),
      at: { hostname: OLD, pathname: "/", search: "", hash: "" },
      referrer: "",
      now: () => world.clock.now,
    };
    const both = await Promise.all([leaveFormer(deps), leaveFormer(deps)]);
    expect(both).toEqual([
      { kind: "go", url: arrival },
      { kind: "go", url: arrival },
    ]);
    expect(readPending(storage)?.code).toBe(code);
  });

  it("deux onglets de la nouvelle adresse : la partie n'est prise qu'une fois", async () => {
    const { world, me } = withGame();
    const { arrival } = await departFrom(world);
    const [one, two] = await Promise.all([world.visit(arrival), world.visit(arrival)]);
    expect([viewOf(one), viewOf(two)]).toContainEqual({ kind: "moved" });
    const moved = loadSession(world.storageOf(NEW), SESSION_KEY);
    expect(moved === null ? null : world.server.userOf(moved.access)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });
});

describe("un lien piégé", () => {
  it("un code fait avec la session d'un autre ne fait adopter sa partie à personne", async () => {
    const world = createWorld();
    // Le piégeur confie SA session pour SON appareil, et glisse le code dans un lien.
    const pirate = world.server.player();
    const { digest, secret } = deviceCrypto(globalThis.crypto);
    const reply = await world.server.fetch("https://jeu.test/functions/v1/jeu/demenagement", {
      body: JSON.stringify({ donner: pirate.refresh, appareil: await digest(secret()) }),
      headers: { Authorization: `Bearer ${pirate.access}` },
    });
    const { code } = (await reply.json()) as { code: string };

    // Un visiteur sans déménagement en cours : rien n'est envoyé, il garde sa partie.
    const visitor = world.server.player();
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(visitor));
    expect(await world.visit(`https://${NEW}/#demenagement=${code}`)).toEqual({
      kind: "opened",
      boot: null,
    });
    expect(
      world.server.state.calls.filter((call) => call.path.endsWith("/demenagement")),
    ).toHaveLength(1);
    expect(loadSession(world.storageOf(NEW), SESSION_KEY)).toEqual(visitor);

    // Un visiteur qui attend son propre déménagement : son secret ne prend pas ce code, que la
    // base annule pour de bon (règle F-06) ; la fenêtre le dit, il garde sa partie.
    await world.visit(`https://${NEW}/#demenagement-depuis=${OLD}`);
    expect(viewOf(await world.visit(`https://${NEW}/#demenagement=${code}`))).toMatchObject({
      kind: "failed",
      reason: "expired",
    });
    expect(loadSession(world.storageOf(NEW), SESSION_KEY)).toEqual(visitor);
    expect(world.server.moves.get(code)).toMatchObject({ state: "annule", by: null });
  });

  it("une empreinte d'appareil glissée dans l'ancienne adresse, sans départ, ne confie rien", async () => {
    const { world } = withGame();
    const went = await world.visit(`https://${OLD}/#demenagement-appareil=${"A".repeat(43)}`);
    expect(went).toEqual({ kind: "went", url: `https://${NEW}/#demenagement-depuis=${OLD}` });
    expect(world.server.state.calls).toEqual([]);
  });
});

describe("le déménagement qui échoue : la partie reste à l'ancienne adresse", () => {
  it("trop tard : la fenêtre ramène à l'ancienne adresse, qui reprend sa partie", async () => {
    const { world, me } = withGame();
    const { arrival, code } = await departFrom(world);
    world.advance(6 * MINUTE);
    const failed = viewOf(await world.visit(arrival));
    const back = `https://${OLD}/#demenagement-annule=${code}`;
    expect(failed).toEqual({ kind: "failed", reason: "expired", back });
    expect(readArrival(world.storageOf(NEW))).toBeNull();

    expect(viewOf(await world.visit(back))).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
    expect(world.storageOf(OLD).getItem(MOVE_KEY)).toBe("");
    // La partie reste ici : pas de relance toute seule…
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    // … jusqu'à « Emporter ma partie ».
    const { browser, left } = world.tab(`https://${OLD}/`);
    moveAgain(browser);
    expect(await left).toEqual({ kind: "reloaded" });
    expect(world.storageOf(OLD).getItem(STAY_KEY)).toBe("");
    expect(await world.visit(`https://${OLD}/`)).toMatchObject({ kind: "went" });
    expect(await world.server.renews(kept?.refresh)).toBe(200);
    expect(world.server.state.reused).toEqual([]);
  });

  it("une vraie partie déjà ouverte à la nouvelle adresse n'est jamais écrasée", async () => {
    const { world } = withGame();
    const there = world.server.player(true, 12);
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(there));
    const { arrival } = await departFrom(world);
    expect(viewOf(await world.visit(arrival))).toMatchObject({
      kind: "failed",
      reason: "conflict",
    });
    expect(loadSession(world.storageOf(NEW), SESSION_KEY)).toEqual(there);
    // L'ancienne adresse, revenue avec son jeton encore valable : le serveur dit « gardée ».
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect([...world.server.users.values()].some((user) => user.deleted)).toBe(false);
    expect(world.server.state.reused).toEqual([]);
  });

  it.each([
    [KEPT_KEY, "dans l'heure", false],
    [KEPT_KEY, "jeton confié expiré", true],
    [PREVIOUS_KEY, "dans l'heure", false],
    [PREVIOUS_KEY, "jeton confié expiré", true],
  ] as const)(
    "une partie gardée à l'ancienne adresse (%s) y reste, clé entière, l'autre partie : %s",
    async (key, _when, expired) => {
      const { world } = withGame();
      const old = world.storageOf(OLD);
      const other = world.server.player();
      const kept = [{ session: other, since: 1, told: true }];
      const left = JSON.stringify(key === KEPT_KEY ? kept : other);
      old.setItem(key, left);
      await world.travel(`https://${OLD}/`);
      if (expired) world.server.expireAccess(readPending(old)?.session.access ?? "");
      await world.travel(`https://${OLD}/`);
      expect(old.getItem(key)).toBe(left);
      expect(await world.server.renews(other.refresh)).toBe(200);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it.each([
    ["gone", null],
    ["kept", 6 * MINUTE],
  ] as const)(
    "une partie gardée ne se rouvre pas pendant un déménagement noté : %s",
    async (status, late) => {
      const { world, me } = withGame();
      const old = world.storageOf(OLD);
      const other = world.server.player();
      old.setItem(KEPT_KEY, JSON.stringify([{ session: other, since: 1, told: true }]));
      if (late === null) await world.travel(`https://${OLD}/`);
      else await departFrom(world);
      world.advance(late ?? 0);
      const kept = keptAt(world, OLD);
      const [game] = kept.list();
      if (game === undefined) throw new Error("aucune partie gardée");
      expect(await kept.reopen(game)).toBe("left");
      await world.travel(`https://${OLD}/`);
      const [left] = kept.list();
      expect(world.server.userOf(left?.session.access ?? "")).toBe(
        world.server.userOf(other.access),
      );
      expect(await world.server.renews(left?.session.refresh)).toBe(200);
      const here = loadSession(old, SESSION_KEY);
      expect(here === null ? null : world.server.userOf(here.access)).toBe(
        status === "kept" ? me : null,
      );
      expect(world.server.state.reused).toEqual([]);
    },
  );

  function withKeptThere() {
    const { world, me } = withGame();
    const there = world.storageOf(NEW);
    const other = world.server.player(true, 40);
    there.setItem(KEPT_KEY, JSON.stringify([{ session: other, since: 1, told: true }]));
    there.setItem(SESSION_KEY, JSON.stringify(world.server.player()));
    const kept = keptAt(world, NEW);
    const [game] = kept.list();
    if (game === undefined) throw new Error("aucune partie gardée");
    const bothSafe = async (): Promise<void> => {
      const here = loadSession(there, SESSION_KEY);
      expect(world.server.userOf(here?.access ?? "")).toBe(me);
      expect(await world.server.renews(here?.refresh)).toBe(200);
      const [left] = kept.list();
      expect(world.server.userOf(left?.session.access ?? "")).toBe(
        world.server.userOf(other.access),
      );
      expect(await world.server.renews(left?.session.refresh)).toBe(200);
      expect(world.server.state.reused).toEqual([]);
    };
    const during = async (page: string): Promise<Visit> => {
      const { fetch } = world.server;
      const slow = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const reply = await fetch(input, init);
        const body = typeof init?.body === "string" ? init.body : "";
        if (body.includes("prendre")) expect(await kept.reopen(game)).toBe("left");
        return reply;
      };
      return world.visit(page, "", { fetch: slow });
    };
    return { world, kept, game, bothSafe, during };
  }

  it("une partie gardée ne se rouvre pas tant qu'une arrivée attend sa réponse", async () => {
    const { world, kept, game, bothSafe } = withKeptThere();
    const { arrival } = await departFrom(world);
    world.server.state.loseNextReply = true;
    await world.visit(arrival);
    expect(await kept.reopen(game)).toBe("left");
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    await bothSafe();
  });

  it("une partie gardée ne se rouvre pas pendant que la partie arrive", async () => {
    const { world, during, bothSafe } = withKeptThere();
    const { arrival } = await departFrom(world);
    expect(viewOf(await during(arrival))).toEqual({ kind: "moved" });
    await bothSafe();
  });

  it("une partie gardée ne se rouvre pas pendant qu'un code renvoyé est échangé", async () => {
    const { world, during, bothSafe } = withKeptThere();
    await departFrom(world);
    world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
    const back = await world.visit(`https://${OLD}/`);
    if (back.kind !== "went") throw new Error("pas de renvoi");
    expect(viewOf(await during(back.url))).toEqual({ kind: "moved" });
    await bothSafe();
  });

  it("un code renvoyé dont la réponse se perd : la visite suivante le représente", async () => {
    const { world, bothSafe } = withKeptThere();
    const { code } = await departFrom(world);
    world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
    const back = await world.visit(`https://${OLD}/`);
    if (back.kind !== "went") throw new Error("pas de renvoi");
    world.server.state.loseNextReply = true;
    expect(viewOf(await world.visit(back.url))).toMatchObject({ reason: "network" });
    expect(readArrival(world.storageOf(NEW))?.code).toBe(code);
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    await bothSafe();
  });

  it("un code jamais pris, purgé au bout de 30 jours : inconnu, donc la partie est ici", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    world.advance(31 * 24 * 60 * MINUTE);
    world.server.purge();
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
  });

  it("le jeton confié a expiré : sans le code annulé rapporté, on ne reprend rien ici", async () => {
    const { world } = withGame();
    const { code } = await departFrom(world);
    world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
    // Un lien qui porte un autre code annulé ne fait rien reprendre : le code est renvoyé.
    const returned = `https://${NEW}/#demenagement-retour=${code}&demenagement-de=${OLD}`;
    expect(await world.visit(`https://${OLD}/#demenagement-annule=${"z".repeat(43)}`)).toEqual({
      kind: "went",
      url: returned,
    });
    expect(readPending(world.storageOf(OLD))?.code).toBe(code);
    // La nouvelle adresse, qui attend ce déménagement, le prend avec son secret.
    expect(viewOf(await world.visit(returned))).toEqual({ kind: "moved" });
    expect(world.server.state.reused).toEqual([]);
  });

  it("le serveur ne donne pas de code : on reste, la session est intacte, on réessaiera", async () => {
    const { world } = withGame();
    const asked = await world.visit(`https://${OLD}/`);
    const device = asked.kind === "went" ? await world.visit(asked.url) : asked;
    const fetch = world.server.fetch;
    const failing: typeof fetch = (input, init) =>
      urlOf(input).endsWith("/demenagement")
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : fetch(input, init);
    const stay = await world.visit(device.kind === "went" ? device.url : "", "", {
      fetch: failing,
    });
    expect(viewOf(stay)).toEqual({ kind: "stay" });
    expect(world.storageOf(OLD).getItem(MOVE_KEY)).toBeNull();
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(await world.server.renews(kept?.refresh)).toBe(200);
    // Sans drapeau « reste » : la prochaine visite réessaie toute seule.
    expect(world.storageOf(OLD).getItem(STAY_KEY)).toBeNull();
    expect(await world.visit(`https://${OLD}/`)).toMatchObject({ kind: "went" });
  });

  it("parti chercher l'appareil, jamais revenu : au bout de 2 minutes, on reste ici", async () => {
    const { world } = withGame();
    expect(await world.visit(`https://${OLD}/`)).toMatchObject({ kind: "went" });
    // Revenu tout de suite (un autre onglet, un retour en arrière) : on repart chercher.
    expect(await world.visit(`https://${OLD}/`)).toMatchObject({ kind: "went" });
    world.advance(3 * MINUTE);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(world.storageOf(OLD).getItem(DEPART_KEY)).toBe("");
  });

  it("une session refusée : le jeu s'ouvre ici et le dit lui-même", async () => {
    const world = createWorld();
    const session = JSON.stringify({ access: "X", refresh: "inconnu" });
    world.storageOf(OLD).setItem(SESSION_KEY, session);
    const { device } = await (async () => {
      const asked = await world.visit(`https://${OLD}/`);
      const found = asked.kind === "went" ? await world.visit(asked.url) : asked;
      return { device: found.kind === "went" ? found.url : "" };
    })();
    expect(await world.visit(device)).toEqual({ kind: "opened", boot: null });
  });

  it("pas de réseau à l'ancienne adresse, revenue : on ne sait pas, rien ne s'ouvre", async () => {
    const { world } = withGame();
    await departFrom(world);
    world.server.state.down = true;
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "unreachable" });
    expect(readPending(world.storageOf(OLD))).not.toBeNull();
  });

  it("pas de réseau à l'arrivée : on propose de réessayer, puis ça marche", async () => {
    const { world } = withGame();
    const { arrival } = await departFrom(world);
    world.server.state.down = true;
    const failed = await world.visit(arrival);
    expect(viewOf(failed)).toEqual({ kind: "failed", reason: "network", back: null });
    world.server.state.down = false;
    const boot = failed.kind === "opened" ? failed.boot : null;
    expect(await boot?.retry()).toEqual({ kind: "moved" });
  });

  it("un code inconnu du serveur : rien, l'arrivée gardée s'efface, le jeu s'ouvre", async () => {
    const world = createWorld();
    await world.visit(`https://${NEW}/#demenagement-depuis=${OLD}`);
    expect(await world.visit(`https://${NEW}/#demenagement=${"q".repeat(43)}`)).toEqual({
      kind: "opened",
      boot: null,
    });
    expect(readArrival(world.storageOf(NEW))).toBeNull();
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

describe("un échec, puis l'ancienne adresse rouverte bien plus tard (règle F-06)", () => {
  const HOURS_2 = 2 * 60 * MINUTE;

  /** Le jeton d'accès confié a expiré (une heure chez Supabase). */
  function expireAccess(world: ReturnType<typeof createWorld>) {
    world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
  }

  it("trop tard, « Continuer », plus d'une heure : la partie est reprise, jamais perdue", async () => {
    const { world, me } = withGame();
    const { arrival, code } = await departFrom(world);
    world.advance(6 * MINUTE);
    // L'échec, puis « Continuer » : la nouvelle adresse a oublié l'arrivée.
    expect(viewOf(await world.visit(arrival))).toMatchObject({ kind: "failed", reason: "expired" });
    expect(readArrival(world.storageOf(NEW))).toBeNull();
    world.advance(HOURS_2);
    expireAccess(world);
    const { trail, last } = await world.travel(`https://${OLD}/`);
    expect(trail).toEqual([
      `https://${OLD}/`,
      `https://${NEW}/#demenagement-retour=${code}&demenagement-de=${OLD}`,
      `https://${OLD}/#demenagement-annule=${code}`,
    ]);
    expect(viewOf(last)).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
    expect(await world.server.renews(kept?.refresh)).toBe(200);
    // Et la fois suivante, la partie s'ouvre ici, sans aller-retour.
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(world.server.state.reused).toEqual([]);
  });

  it("un code jamais ouvert à la nouvelle adresse, périmé : annulé pour de bon, partie reprise", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    world.storageOf(NEW).clear();
    world.advance(HOURS_2);
    expireAccess(world);
    const { last } = await world.travel(`https://${OLD}/`);
    expect(viewOf(last)).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
    expect([...world.server.moves.values()].map((move) => move.state)).toEqual(["annule"]);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un conflit, « Continuer », plus d'une heure : chacune reste où elle est", async () => {
    const { world, me } = withGame();
    const there = world.server.player(true, 12);
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(there));
    const { arrival } = await departFrom(world);
    expect(viewOf(await world.visit(arrival))).toMatchObject({ reason: "conflict" });
    world.advance(HOURS_2);
    expireAccess(world);
    expect(viewOf((await world.travel(`https://${OLD}/`)).last)).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
    expect(loadSession(world.storageOf(NEW), SESSION_KEY)).toEqual(there);
    expect(world.server.state.reused).toEqual([]);
  });

  it("purgé au bout de 30 jours : inconnu, donc jamais pris, la partie est reprise", async () => {
    const { world, me } = withGame();
    const { arrival } = await departFrom(world);
    world.advance(6 * MINUTE);
    await world.visit(arrival);
    world.advance(31 * 24 * 60 * MINUTE);
    world.server.purge();
    expireAccess(world);
    expect(viewOf((await world.travel(`https://${OLD}/`)).last)).toEqual({ kind: "stay" });
    const kept = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(kept === null ? null : world.server.userOf(kept.access)).toBe(me);
  });

  it("la partie avait suivi : la nouvelle adresse s'ouvre sur elle, sans rien rendre", async () => {
    const { world, me } = withGame();
    const { trail } = await world.travel(`https://${OLD}/`);
    expect(trail).toHaveLength(4);
    world.advance(HOURS_2);
    // L'ancienne adresse avait gardé de côté la session confiée ; son jeton a expiré.
    world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
    const { last } = await world.travel(`https://${OLD}/`);
    expect(last).toEqual({ kind: "opened", boot: null });
    const moved = loadSession(world.storageOf(NEW), SESSION_KEY);
    expect(moved === null ? null : world.server.userOf(moved.access)).toBe(me);
    expect(await world.server.renews(moved?.refresh)).toBe(200);
    expect(world.server.state.reused).toEqual([]);
  });

  it("jeton refusé dans les 5 minutes, arrivée gardée avec un ancien code : jamais deux fois", async () => {
    // L'essai du gardien : une panne de l'authentification refuse le jeton de l'ancienne adresse
    // pendant que le code vaut encore, et l'arrivée garde le code d'un essai précédent coupé.
    const { world, me } = withGame();
    const { arrival, code } = await departFrom(world);
    const kept = readArrival(world.storageOf(NEW));
    writeArrival(world.storageOf(NEW), {
      device: kept?.device ?? "",
      from: OLD,
      code: "K".repeat(43),
    });
    expireAccess(world);
    const { trail, last } = await world.travel(`https://${OLD}/`);
    // La nouvelle adresse a fait annuler le code par la base : l'ancienne reprend sa partie.
    expect(trail.at(-1)).toBe(`https://${OLD}/#demenagement-annule=${code}`);
    expect(viewOf(last)).toEqual({ kind: "stay" });
    expect(world.server.moves.get(code)?.state).toBe("annule");
    // L'onglet du code arrive ensuite à la nouvelle adresse : trop tard, rien n'est pris.
    const late = viewOf(await world.visit(arrival));
    expect(late).toMatchObject({ kind: "failed", reason: "expired" });
    const old = loadSession(world.storageOf(OLD), SESSION_KEY);
    expect(old === null ? null : world.server.userOf(old.access)).toBe(me);
    expect(await world.server.renews(old?.refresh)).toBe(200);
    expect(world.server.state.reused).toEqual([]);
  });

  it("le secret gardé pour un autre code n'est jamais présenté pour un code renvoyé", async () => {
    const storage = memory({ [SESSION_KEY]: JSON.stringify({ access: "A1", refresh: "R1" }) });
    const other = { device: "D".repeat(43), from: OLD, code: "K".repeat(43) };
    writeArrival(storage, other);
    const sent: unknown[] = [];
    const post = (_path: string, body: unknown) => {
      sent.push(body);
      return Promise.resolve(new Response(JSON.stringify({ status: "gone" })));
    };
    const { digest } = deviceCrypto(globalThis.crypto);
    const returned = { code: "C".repeat(43), from: OLD };
    const outcome = await returnHome(
      { storage, post, digest, secret: () => "S".repeat(43) },
      returned,
    );
    expect(outcome).toEqual({ kind: "none" });
    expect(sent).toEqual([{ prendre: returned.code, preuve: "S".repeat(43) }]);
    expect(readArrival(storage)).toEqual(other);
  });

  it("un code renvoyé glissé dans un lien : rien n'est pris (le code est annulé), le visiteur garde sa partie", async () => {
    const world = createWorld();
    const pirate = world.server.player();
    const { digest, secret } = deviceCrypto(globalThis.crypto);
    const reply = await world.server.fetch("https://jeu.test/functions/v1/jeu/demenagement", {
      body: JSON.stringify({ donner: pirate.refresh, appareil: await digest(secret()) }),
      headers: { Authorization: `Bearer ${pirate.access}` },
    });
    const { code } = (await reply.json()) as { code: string };
    const visitor = world.server.player();
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(visitor));
    const { last } = await world.travel(
      `https://${NEW}/#demenagement-retour=${code}&demenagement-de=${OLD}`,
    );
    expect(last).toEqual({ kind: "opened", boot: null });
    expect(loadSession(world.storageOf(NEW), SESSION_KEY)).toEqual(visitor);
    expect(world.server.moves.get(code)).toMatchObject({ state: "annule", by: null });
    // Une adresse de retour qui n'est pas celle du jeu : ignorée.
    const elsewhere = await world.visit(
      `https://${NEW}/#demenagement-retour=${code}&demenagement-de=piege.example`,
    );
    expect(elsewhere).toEqual({ kind: "opened", boot: null });
  });
});
