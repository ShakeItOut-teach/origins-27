import { describe, expect, it, vi } from "vitest";
import { SETTLE_MS, moveAgain, settleAddress } from "../addressBoot";
import type { Browser } from "../addressBoot";
import { SERVER, createWorld } from "./addressWorld.fixture";
import type { Visit } from "./addressWorld.fixture";
import { createApi } from "./api";
import { pendingGestures } from "./gestures";
import { ARRIVAL_KEY, readArrival, readPending, writeArrival } from "./newAddress";
import { passageStart, readPassage, savePassage } from "./passageRecord";
import { LINK_KEY, SESSION_KEY, loadSession } from "./session";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type World = ReturnType<typeof createWorld>;

function withGame() {
  const world = createWorld();
  const mine = world.server.player(true, 30);
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(mine));
  return { world, me: world.server.userOf(mine.access) };
}

function urlAfter(visit: Visit): string {
  if (visit.kind !== "went") throw new Error("la page n'est pas partie");
  return visit.url;
}

async function departFrom(world: World) {
  const asked = urlAfter(await world.visit(`https://${OLD}/`));
  const device = urlAfter(await world.visit(asked));
  return urlAfter(await world.visit(device));
}

async function returnedFrom(world: World) {
  world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
  return urlAfter(await world.visit(`https://${OLD}/`));
}

function viewOf(visit: Visit) {
  return visit.kind === "opened" ? (visit.boot?.view ?? null) : visit;
}

function playerAt(world: World, host: string) {
  const session = loadSession(world.storageOf(host), SESSION_KEY);
  return session === null ? null : world.server.userOf(session.access);
}

async function harvestOn(world: World, page: string) {
  const { hostname, search, hash } = new URL(page);
  const api = createApi({
    ...SERVER,
    fetch: world.server.fetch,
    storage: world.storageOf(hostname),
    now: () => world.clock.now,
    former: hostname === OLD,
    address: { search, hash },
  });
  const link = await api.link;
  await api.sanctionSeen(1);
  const player = playerAt(world, hostname) ?? "";
  const user = world.server.users.get(player);
  if (user === undefined) throw new Error("personne ne joue ici");
  world.server.users.set(player, { ...user, harvests: user.harvests + 1 });
  return { player, link };
}

const REFUSED_HERE = JSON.stringify({ access: "X", refresh: "inconnu" });

async function newGameAt(world: World, page: string) {
  world.storageOf(NEW).setItem(SESSION_KEY, "");
  return viewOf(await world.visit(page));
}

async function stuckOn(world: World, page: string) {
  const { browser, left, url } = world.tab(page);
  const boot = await settleAddress(SERVER, browser);
  expect(boot?.view).toEqual({ kind: "unreachable" });
  const retried = async (): Promise<string> => {
    boot?.retry();
    expect(await left).toEqual({ kind: "reloaded" });
    return url();
  };
  return { retried };
}

function cutOn(world: World, code: string, reached: boolean): Partial<Browser> {
  return {
    fetch: async (input, init) => {
      const isCut = JSON.stringify([init?.body]).includes(code);
      if (isCut && !reached) throw new TypeError("réseau");
      const reply = await world.server.fetch(input, init);
      if (isCut) throw new TypeError("réseau");
      return reply;
    },
  };
}

function keepTwo(world: World, code: string, next: string) {
  const kept = readArrival(world.storageOf(NEW));
  if (kept === null) throw new Error("aucune arrivée gardée");
  writeArrival(world.storageOf(NEW), { ...kept, code, next });
}

function codeOf(page: string): string {
  return new URLSearchParams(new URL(page).hash.slice(1)).get("demenagement") ?? "";
}

describe("à l'arrivée, le serveur n'a pas dit où est la partie", () => {
  it("réponse perdue à l'arrivée : rien ne s'ouvre tant que le serveur n'a pas dit où est la partie", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.server.state.loseNextReply = true;
    const { retried } = await stuckOn(world, arrival);
    expect(arrival).toContain(readArrival(world.storageOf(NEW))?.code);
    expect(await retried()).toBe(arrival);
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("réponse perdue, puis une récolte dans un autre onglet : les deux parties restent", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.server.state.loseNextReply = true;
    const { retried } = await stuckOn(world, arrival);
    const { player } = await harvestOn(world, `https://${NEW}/`);
    expect(viewOf(await world.visit(await retried()))).toMatchObject({ reason: "conflict" });
    expect(playerAt(world, NEW)).toBe(player);
    expect(world.server.users.get(player)?.deleted).toBe(false);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un compte d'arrivée sans récolte mais qui a un nom : les deux parties restent", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    const there = world.server.player();
    const player = world.server.userOf(there.access) ?? "";
    world.server.users.set(player, { anonymous: true, harvests: 0, named: true, deleted: false });
    world.storageOf(NEW).setItem(SESSION_KEY, JSON.stringify(there));
    expect(viewOf(await world.visit(arrival))).toMatchObject({ reason: "conflict" });
    expect(playerAt(world, NEW)).toBe(player);
    expect(world.server.users.get(player)?.deleted).toBe(false);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("le compte d'arrivée est refusé : le jeu s'ouvre et le dit, sans boucle", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    expect(await world.visit(arrival)).toEqual({ kind: "opened", boot: null });
    expect(world.storageOf(NEW).getItem(SESSION_KEY)).toBe(REFUSED_HERE);
    expect(arrival).toContain(readArrival(world.storageOf(NEW))?.code);
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("trop de comptes créés à l'arrivée : l'attente se dit, le code reste, et la partie arrive ensuite", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.server.state.crowded = true;
    const { browser, left, url } = world.tab(arrival);
    const boot = await settleAddress(SERVER, browser);
    expect(boot?.view).toEqual({ kind: "crowded" });
    expect(arrival).toContain(readArrival(world.storageOf(NEW))?.code);
    boot?.retry();
    expect(await left).toEqual({ kind: "reloaded" });
    world.server.state.crowded = false;
    expect(viewOf(await world.visit(url()))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("trop de comptes créés, un code renvoyé : il attend aussi, puis l'ancienne adresse reprend", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    world.advance(6 * MINUTE);
    const returned = await returnedFrom(world);
    world.server.state.crowded = true;
    const { browser, url } = world.tab(returned);
    expect((await settleAddress(SERVER, browser))?.view).toEqual({ kind: "crowded" });
    world.server.state.crowded = false;
    const back = urlAfter(await world.visit(url()));
    expect(viewOf(await world.visit(back))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
  });

  it.each([
    ["cut", { arrivalAccountKept: 1 }],
    ["broken", { arrivalAccountKept: 1 }],
    ["done", {}],
  ] as const)(
    "la suppression du compte provisoire (%s) : la partie arrive toujours, et un échec est compté",
    async (deletion, counted) => {
      const { world, me } = withGame();
      const arrival = await departFrom(world);
      world.server.state.deletion = deletion;
      expect(viewOf(await world.visit(arrival))).toEqual({ kind: "moved" });
      expect(playerAt(world, NEW)).toBe(me);
      expect(pendingGestures(world.storageOf(NEW))).toEqual(counted);
    },
  );

  it("compte d'arrivée refusé, puis nouvelle partie : la partie qui déménageait arrive", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    for (const page of [arrival, `https://${NEW}/`]) {
      expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
    }
    expect(await newGameAt(world, `https://${NEW}/`)).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("compte d'arrivée refusé sur un ancien code gardé : c'est le code neuf qui reste", async () => {
    const { world, me } = withGame();
    const first = await departFrom(world);
    world.server.state.down = true;
    await stuckOn(world, first);
    world.server.state.down = false;
    world.advance(6 * MINUTE);
    await world.visit(`https://${OLD}/`);
    moveAgain(world.tab(`https://${OLD}/`).browser);
    const second = await departFrom(world);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    expect(await world.visit(second)).toEqual({ kind: "opened", boot: null });
    expect(await newGameAt(world, `https://${NEW}/`)).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
  });

  it.each([
    ["encore bon", 0],
    ["périmé", 6 * MINUTE],
  ])(
    "compte d'arrivée refusé, puis un code étranger dans l'adresse : le vrai code reste, et la partie arrive (code %s)",
    async (_, later) => {
      const { world, me } = withGame();
      const arrival = await departFrom(world);
      world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
      for (const page of [arrival, `https://${NEW}/#demenagement=${"F".repeat(43)}`]) {
        expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
      }
      world.advance(later);
      const view = await newGameAt(world, `https://${NEW}/`);
      if (later === 0) expect(view).toEqual({ kind: "moved" });
      else {
        expect(view).toMatchObject({ kind: "failed", reason: "expired" });
        const back = view?.kind === "failed" ? view.back : "";
        expect(viewOf(await world.visit(back))).toEqual({ kind: "stay" });
      }
      expect(playerAt(world, later === 0 ? NEW : OLD)).toBe(me);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it("compte refusé : deux codes gardés survivent aux visites, et un troisième ne prend la place d'aucun", async () => {
    const { world } = withGame();
    const arrival = await departFrom(world);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    const [second, third] = ["F".repeat(43), "G".repeat(43)];
    await world.visit(arrival);
    const first = readArrival(world.storageOf(NEW));
    expect(arrival).toContain(first?.code);
    const steps = [
      [`#demenagement=${second}`, second],
      ["", second],
      [`#demenagement-depuis=${OLD}`, second],
      [`#demenagement=${String(first?.code)}`, second],
      [`#demenagement=${third}`, second],
    ] as const;
    for (const [hash, next] of steps) {
      await world.visit(`https://${NEW}/${hash}`);
      expect(readArrival(world.storageOf(NEW))).toEqual({ ...first, next });
    }
  });

  it.each([
    ["l'appareil l'attendait", false],
    ["l'appareil ne l'attendait plus", true],
  ])(
    "code renvoyé (%s), compte d'arrivée refusé, puis nouvelle partie : l'ancienne adresse reprend la partie",
    async (_, forgotten) => {
      const { world, me } = withGame();
      await departFrom(world);
      world.advance(2 * HOUR);
      const returned = await returnedFrom(world);
      if (forgotten) world.storageOf(NEW).clear();
      world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
      expect(await world.visit(returned)).toEqual({ kind: "opened", boot: null });
      const failed = await newGameAt(world, `https://${NEW}/`);
      if (failed?.kind !== "failed") throw new Error("le code renvoyé n'a pas eu de réponse");
      expect(viewOf(await world.visit(failed.back))).toEqual({ kind: "stay" });
      expect(playerAt(world, OLD)).toBe(me);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it("un code renvoyé, compte refusé : une arrivée gardée pour un autre code ne change pas", async () => {
    const { world } = withGame();
    await departFrom(world);
    const returned = await returnedFrom(world);
    const other = JSON.stringify({ device: "D".repeat(43), from: OLD, code: "C".repeat(43) });
    world.storageOf(NEW).setItem(ARRIVAL_KEY, other);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    expect(await world.visit(returned)).toEqual({ kind: "opened", boot: null });
    expect(world.storageOf(NEW).getItem(ARRIVAL_KEY)).toBe(other);
  });

  it.each([
    ["compte refusé", true],
    ["compte bon", false],
  ])(
    "un code renvoyé, premier de deux gardés : le second reste, et la partie arrive (%s)",
    async (_, refused) => {
      const { world, me } = withGame();
      const [first, second] = ["A".repeat(43), codeOf(await departFrom(world))];
      keepTwo(world, first, second);
      const page = `https://${NEW}/#demenagement-retour=${first}&demenagement-de=${OLD}`;
      if (refused) {
        world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
        expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
        expect(readArrival(world.storageOf(NEW))).toMatchObject({ code: first, next: second });
        expect(await newGameAt(world, `https://${NEW}/`)).toEqual({ kind: "moved" });
      } else {
        expect(viewOf((await world.travel(page)).last)).toEqual({ kind: "moved" });
      }
      expect(playerAt(world, NEW)).toBe(me);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it("premier code périmé, l'appel du second coupé : réessayer dit encore que la partie est restée à l'ancienne adresse", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    const foreign = "F".repeat(43);
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    await world.visit(arrival);
    await world.visit(`https://${NEW}/#demenagement=${foreign}`);
    world.advance(6 * MINUTE);
    world.storageOf(NEW).setItem(SESSION_KEY, "");
    const cut = await world.visit(`https://${NEW}/`, "", cutOn(world, foreign, false));
    expect(viewOf(cut)).toEqual({ kind: "unreachable" });
    const told = viewOf(await world.visit(`https://${NEW}/`));
    if (told?.kind !== "failed") throw new Error("l'échec du premier code n'est plus dit");
    expect(told.reason).toBe("expired");
    expect(viewOf(await world.visit(told.back))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
  });

  it("deux codes gardés, le second périmé, l'appel d'un troisième coupé : c'est l'échec du second qui reste dit", async () => {
    const { world, me } = withGame();
    const second = codeOf(await departFrom(world));
    keepTwo(world, "A".repeat(43), second);
    world.advance(6 * MINUTE);
    const third = "G".repeat(43);
    const page = `https://${NEW}/#demenagement=${third}`;
    const cut = await world.visit(page, "", cutOn(world, third, false));
    expect(viewOf(cut)).toEqual({ kind: "unreachable" });
    const told = viewOf(await world.visit(page));
    if (told?.kind !== "failed") throw new Error("l'échec du second code n'est plus dit");
    expect(viewOf(await world.visit(told.back))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
  });

  it("second code pris, réponse perdue, puis renvoyé par l'ancienne adresse : la partie arrive", async () => {
    const { world, me } = withGame();
    const first = codeOf(await departFrom(world));
    world.advance(6 * MINUTE);
    await world.visit(`https://${OLD}/`);
    moveAgain(world.tab(`https://${OLD}/`).browser);
    const second = codeOf(await departFrom(world));
    keepTwo(world, first, second);
    const cut = await world.visit(`https://${NEW}/`, "", cutOn(world, second, true));
    expect(viewOf(cut)).toEqual({ kind: "unreachable" });
    expect(world.server.moves.get(second)?.state).toBe("parti");
    expect(viewOf(await world.visit(await returnedFrom(world)))).toEqual({ kind: "moved" });
    expect(readArrival(world.storageOf(NEW))).toBeNull();
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it.each([
    ["tout de suite", false],
    ["après un vieux code renvoyé, coupé lui aussi", true],
  ])(
    "code pris, réponse perdue, puis un troisième code pendant que le compte est refusé (%s) : la partie arrive",
    async (_, old) => {
      const { world, me } = withGame();
      const first = codeOf(await departFrom(world));
      world.advance(6 * MINUTE);
      await world.visit(`https://${OLD}/`);
      moveAgain(world.tab(`https://${OLD}/`).browser);
      const second = codeOf(await departFrom(world));
      keepTwo(world, first, second);
      await world.visit(`https://${NEW}/`, "", cutOn(world, second, true));
      expect(world.server.moves.get(second)?.state).toBe("parti");
      if (old) {
        const page = `https://${NEW}/#demenagement-retour=${first}&demenagement-de=${OLD}`;
        await world.visit(page, "", cutOn(world, first, false));
        expect(readArrival(world.storageOf(NEW))).toMatchObject({ code: first, next: second });
      }
      const waiting = world.storageOf(NEW).getItem(SESSION_KEY) ?? "";
      world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
      const third = `https://${NEW}/#demenagement=${"F".repeat(43)}`;
      expect(await world.visit(third)).toEqual({ kind: "opened", boot: null });
      world.storageOf(NEW).setItem(SESSION_KEY, waiting);
      expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
      expect(playerAt(world, NEW)).toBe(me);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it("code pris, réponse perdue, puis l'appel du vieux code coupé : la partie arrive sans l'attendre", async () => {
    const { world, me } = withGame();
    const first = await departFrom(world);
    world.server.state.down = true;
    await stuckOn(world, first);
    world.server.state.down = false;
    world.advance(6 * MINUTE);
    await world.visit(`https://${OLD}/`);
    moveAgain(world.tab(`https://${OLD}/`).browser);
    const second = await departFrom(world);
    const lost = await world.visit(second, "", cutOn(world, codeOf(second), true));
    expect(viewOf(lost)).toEqual({ kind: "unreachable" });
    const again = await world.visit(second, "", cutOn(world, codeOf(first), false));
    expect(viewOf(again)).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("deux codes étrangers gardés, le bon en troisième, compte refusé : la partie attend à l'ancienne adresse", async () => {
    const { world, me } = withGame();
    const third = await departFrom(world);
    keepTwo(world, "F".repeat(43), "G".repeat(43));
    world.storageOf(NEW).setItem(SESSION_KEY, REFUSED_HERE);
    expect(await world.visit(third)).toEqual({ kind: "opened", boot: null });
    expect(await newGameAt(world, `https://${NEW}/`)).toBeNull();
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un code renvoyé dont la réponse se perd : la visite suivante attend encore la partie", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    const returned = await returnedFrom(world);
    world.server.state.loseNextReply = true;
    await stuckOn(world, returned);
    world.server.state.down = true;
    await stuckOn(world, `https://${NEW}/`);
    world.server.state.down = false;
    expect(viewOf(await world.visit(`https://${NEW}/`))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("un ancien code gardé, un code neuf dans l'adresse, une panne sur l'ancien : réessayer prend le neuf", async () => {
    const { world, me } = withGame();
    const first = await departFrom(world);
    world.server.state.down = true;
    await stuckOn(world, first);
    world.server.state.down = false;
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
    moveAgain(world.tab(`https://${OLD}/`).browser);
    const second = await departFrom(world);
    world.server.state.down = true;
    const { retried } = await stuckOn(world, second);
    world.server.state.down = false;
    expect(viewOf(await world.visit(await retried()))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.server.state.reused).toEqual([]);
  });

  it("transfert coupé avant que le code soit gardé : réessayer le représente", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    const { browser, left, url } = world.tab(arrival, "", {
      locks: { request: () => new Promise(() => undefined) },
    });
    const settling = settleAddress(SERVER, browser);
    await vi.waitFor(() => {
      expect(world.events.at(-1)).toBe("wait");
    });
    world.advance(SETTLE_MS);
    const boot = await settling;
    expect(boot?.view).toEqual({ kind: "unreachable" });
    boot?.retry();
    expect(await left).toEqual({ kind: "reloaded" });
    expect(viewOf(await world.visit(url()))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
  });

  it("une fois la partie arrivée, son code ne revient jamais dans l'adresse", async () => {
    const { world } = withGame();
    const arrival = await departFrom(world);
    const { browser, url } = world.tab(arrival);
    expect((await settleAddress(SERVER, browser))?.view).toEqual({ kind: "moved" });
    world.advance(SETTLE_MS);
    await Promise.resolve();
    expect(url()).toBe(`https://${NEW}/`);
  });

  it("un code renvoyé que cet appareil n'attend plus : réessayer recharge et le représente, sans rien garder", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    world.storageOf(NEW).clear();
    const returned = await returnedFrom(world);
    world.server.state.down = true;
    const { retried } = await stuckOn(world, returned);
    expect(readArrival(world.storageOf(NEW))).toBeNull();
    const again = await retried();
    expect(again).toContain("#demenagement-retour=");
    world.server.state.down = false;
    const back = urlAfter(await world.visit(again));
    expect(back).toContain(`https://${OLD}/#demenagement-annule=`);
    expect(viewOf(await world.visit(back))).toEqual({ kind: "stay" });
    expect(playerAt(world, OLD)).toBe(me);
  });

  it("un code renvoyé déjà pris : réessayer ouvre le jeu sur la partie, en rechargeant", async () => {
    const { world, me } = withGame();
    await world.travel(`https://${OLD}/`);
    const returned = await returnedFrom(world);
    world.server.state.down = true;
    const { retried } = await stuckOn(world, returned);
    world.server.state.down = false;
    expect(await world.visit(await retried())).toEqual({ kind: "opened", boot: null });
    expect(playerAt(world, NEW)).toBe(me);
  });
});

describe("à l'arrivée, la partie d'ici est déjà dans l'application", () => {
  it("une partie qui arrive fait quitter l'écran du départ", async () => {
    const { world, me } = withGame();
    const storage = world.storageOf(NEW);
    savePassage(storage, { step: "gone" });
    expect(viewOf(await world.visit(await departFrom(world)))).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
    expect(readPassage(storage)).toBeNull();
    expect(passageStart(storage, { newApp: false, link: "none" })).toBeNull();
  });

  it("un code périmé n'ouvre pas de jeu vide : l'écran du départ reste", async () => {
    const { world } = withGame();
    const arrival = await departFrom(world);
    savePassage(world.storageOf(NEW), { step: "gone" });
    world.advance(6 * MINUTE);
    expect(viewOf(await world.visit(arrival))).toMatchObject({ kind: "failed" });
    expect(readPassage(world.storageOf(NEW))).toEqual({ step: "gone" });
  });
});

describe("à l'ancienne adresse, un lien par courriel ouvert pendant un déménagement noté", () => {
  const REFUSED = ["?code=dejaservi", "#error_code=otp_expired", "#access_token=x"];

  it.each(REFUSED)(
    "lien refusé (%s), partie arrivée : la partie s'ouvre et le lien se dit",
    async (link) => {
      const { world, me } = withGame();
      await world.travel(`https://${OLD}/`);
      const { trail } = await world.travel(`https://${OLD}/${link}`);
      const { player, link: told } = await harvestOn(world, trail.at(-1) ?? "");
      expect(told).toBe("expired");
      const next = await world.travel(`https://${OLD}/`);
      expect(playerAt(world, new URL(next.trail.at(-1) ?? "").hostname)).toBe(player);
      expect(player).toBe(me);
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it.each(REFUSED)(
    "lien refusé (%s), code périmé : la partie reprise ici s'ouvre",
    async (link) => {
      const { world, me } = withGame();
      await departFrom(world);
      world.advance(6 * MINUTE);
      const page = `https://${OLD}/${link}`;
      expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
      const { player } = await harvestOn(world, page);
      expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
      expect(playerAt(world, OLD)).toBe(player);
      expect(player).toBe(me);
    },
  );

  it.each(REFUSED)(
    "lien refusé (%s), jeton confié expiré : la partie reprise ici s'ouvre et le lien se dit",
    async (link) => {
      const { world, me } = withGame();
      await departFrom(world);
      world.advance(2 * HOUR);
      world.server.expireAccess(readPending(world.storageOf(OLD))?.session.access ?? "");
      const { trail, last } = await world.travel(`https://${OLD}/${link}`);
      expect(last).toEqual({ kind: "opened", boot: null });
      expect(new URL(trail.at(-1) ?? "").hostname).toBe(OLD);
      expect(await harvestOn(world, trail.at(-1) ?? "")).toEqual({ player: me, link: "expired" });
      expect(viewOf(await world.visit(`https://${OLD}/`))).toEqual({ kind: "stay" });
      expect(world.server.state.reused).toEqual([]);
    },
  );

  it("un code encore valable, un lien ouvert : la partie arrive et le lien se dit", async () => {
    const { world, me } = withGame();
    await departFrom(world);
    const { trail, last } = await world.travel(`https://${OLD}/?code=dejaservi`);
    expect(viewOf(last)).toEqual({ kind: "moved" });
    expect(await harvestOn(world, trail.at(-1) ?? "")).toEqual({ player: me, link: "expired" });
  });

  it.each([
    ["?code=valable", "none"],
    ["#error_code=otp_expired", "expired"],
  ])("un lien qui liait un courriel (%s) : on n'en parle que s'il a manqué", async (link, told) => {
    const { world, me } = withGame();
    await world.travel(`https://${OLD}/`);
    const asked = { verifier: "v", askedAt: world.clock.now, purpose: "link", emailHash: "e" };
    world.storageOf(OLD).setItem(LINK_KEY, JSON.stringify(asked));
    const { trail } = await world.travel(`https://${OLD}/${link}`);
    expect(await harvestOn(world, trail.at(-1) ?? "")).toEqual({ player: me, link: told });
  });

  it("pas de réseau : rien ne s'ouvre, et le lien reste dans l'adresse pour l'essai suivant", async () => {
    const { world } = withGame();
    await departFrom(world);
    world.server.state.down = true;
    const before = world.events.length;
    await stuckOn(world, `https://${OLD}/?code=dejaservi`);
    expect(world.events.slice(before)).toEqual(["wait", "fetch"]);
    expect(playerAt(world, OLD)).toBeNull();
  });

  it("un lien encore valable suit la même règle, et son secret reste sur l'appareil", async () => {
    const { world, me } = withGame();
    await world.travel(`https://${OLD}/`);
    const asked = JSON.stringify({ verifier: "v", askedAt: world.clock.now });
    world.storageOf(OLD).setItem(LINK_KEY, asked);
    const { trail } = await world.travel(`https://${OLD}/?code=valable`);
    expect(new URL(trail.at(-1) ?? "").hostname).toBe(NEW);
    expect(playerAt(world, NEW)).toBe(me);
    expect(world.storageOf(OLD).getItem(LINK_KEY)).toBe(asked);
  });

  it("sans déménagement noté, le lien s'ouvre à l'ancienne adresse comme avant", async () => {
    const { world, me } = withGame();
    const page = `https://${OLD}/?code=dejaservi`;
    expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
    expect(await harvestOn(world, page)).toEqual({ player: me, link: "notHere" });
  });
});
