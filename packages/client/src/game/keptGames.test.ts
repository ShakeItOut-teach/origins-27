import { describe, expect, it } from "vitest";
import { comeBackTo, offeredOf } from "./keptDesk";
import { KEPT_KEY } from "./keptGames";
import {
  BACK,
  PREVIOUS_KEY,
  SESSION_KEY,
  START,
  askLink,
  openPage,
  reachable,
  shelf,
  tabLocks,
  twoGames,
} from "./keptServer.fixture";
import type { FakeShelf, KeptServer } from "./keptServer.fixture";
import { MAP_MEMORY_KEY } from "./mapMemory";
import { MOVE_KEY, writeArrival, writePending } from "./newAddress";
import { freshReports, readReportsSeen, saveReportsSeen } from "./reports-seen";
import { SessionLostError } from "./session";
import { SAVE_KEY } from "./store";

const both = (server: KeptServer, storage: FakeShelf) => [...reachable(server, storage)].sort();

async function arrived(harvests: Parameters<typeof twoGames>[0] = {}) {
  const { server, storage } = twoGames(harvests);
  await askLink(server, storage);
  return { server, storage, page: openPage(server, storage, BACK) };
}

async function setAside() {
  const t = await arrived();
  await t.page.fetchState();
  return t;
}

const ARRIVING = {
  ...{ device: "D".repeat(43), code: "C".repeat(43) },
  from: "origins-27.pages.dev",
};

const PAINT = { type: "choosePigment", pigment: "madder" } as const;

const answersIn = () => new Promise((done) => setTimeout(done, 0));

function waitingAndKept() {
  const { server, storage } = twoGames();
  server.add("C", { game: 33, harvests: 5, email: "eva@exemple.test" });
  const kept = { session: server.issue("A"), since: START, told: true };
  storage.setItem(KEPT_KEY, JSON.stringify([kept]));
  storage.setItem(PREVIOUS_KEY, JSON.stringify(server.issue("B")));
  storage.setItem(SESSION_KEY, JSON.stringify(server.issue("C")));
  return { server, storage };
}

const only = <T>(list: readonly T[]): T => {
  const [first] = list;
  if (first === undefined || list.length > 1) throw new Error(`${String(list.length)} parties`);
  return first;
};

describe("un lien ouvre une autre partie déjà commencée (ADR 0238)", () => {
  it("la partie jouée ici reste ouvrable depuis cet appareil", async () => {
    const { server, storage, page } = await arrived();
    expect(await page.link).toBe("opened");
    expect((await page.fetchState()).state.seed).toBe(22);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(server.players.get("A")).toMatchObject({ game: 11, harvests: 40 });
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(only(page.kept.list())).toMatchObject({ since: START, told: false });
  });

  it("le joueur la rouvre, puis revient à l'autre : aucune des deux ne se perd", async () => {
    const { server, storage, page } = await setAside();
    expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
    const back = openPage(server, storage);
    expect((await back.fetchState()).state.seed).toBe(11);
    expect(only(back.kept.list()).told).toBe(true);
    expect(await back.kept.reopen(only(back.kept.list()))).toBe("opened");
    const again = openPage(server, storage);
    expect((await again.fetchState()).state.seed).toBe(22);
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(server.reused).toEqual([]);
    expect(server.sentTo("reprendre")).toHaveLength(1);
  });

  it("rien n'est redemandé aux ouvertures suivantes, et la fenêtre ne revient pas", async () => {
    const { server, storage, page } = await setAside();
    page.kept.seen();
    const sent = server.calls.length;
    for (let visit = 0; visit < 3; visit++) await openPage(server, storage).fetchState();
    expect(server.calls.slice(sent).map(({ path }) => path)).toEqual(
      Array.from({ length: 3 }, () => "/functions/v1/jeu/etat"),
    );
    expect(only(openPage(server, storage).kept.list()).told).toBe(true);
  });

  it("une partie amenée, ou jamais commencée, ne laisse rien derrière elle", async () => {
    const moved = await arrived({ b: 0 });
    expect((await moved.page.fetchState()).state.seed).toBe(11);
    expect(moved.page.kept.list()).toEqual([]);
    const empty = await arrived({ a: 0 });
    expect((await empty.page.fetchState()).state.seed).toBe(22);
    expect(empty.page.kept.list()).toEqual([]);
    expect(empty.storage.getItem(PREVIOUS_KEY)).toBe("");
  });

  it("un serveur d'avant, ou qui ne reconnaît plus la partie : dans le doute, elle est gardée", async () => {
    const old = await arrived();
    old.server.settings.saysKept = false;
    await old.page.fetchState();
    expect(old.page.kept.list()).toHaveLength(1);
    const refused = await arrived();
    refused.server.settings.resume = 400;
    await refused.page.fetchState();
    expect(refused.page.kept.list()).toHaveLength(1);
    expect(refused.storage.getItem(PREVIOUS_KEY)).toBe("");
  });
});

describe("réseau coupé, réponse perdue, deux onglets (ADR 0238)", () => {
  it.each(["grant_type=refresh_token", "reprendre"])(
    "une panne ou une réponse perdue pendant %s : la visite suivante finit le travail",
    async (part) => {
      for (const cut of [500, "lost"] as const) {
        const { server, storage, page } = await arrived();
        await page.link;
        server.cuts.set(part, cut);
        await expect(page.fetchState()).rejects.toThrow();
        server.cuts.clear();
        expect(server.playerIn(storage, PREVIOUS_KEY)).toBe("A");
        const later = openPage(server, storage);
        expect((await later.fetchState()).state.seed).toBe(22);
        expect(later.kept.list()).toHaveLength(1);
        expect(both(server, storage)).toEqual(["A", "B"]);
      }
    },
  );

  it("la partie amenée dont la réponse s'est perdue n'est pas dite gardée", async () => {
    const { server, storage, page } = await arrived({ b: 0 });
    await page.link;
    server.cuts.set("reprendre", "lost");
    await expect(page.fetchState()).rejects.toThrow();
    server.cuts.clear();
    const later = openPage(server, storage);
    expect((await later.fetchState()).state.seed).toBe(11);
    expect(later.kept.list()).toEqual([]);
  });

  it("deux onglets à la fois : un seul transfert, aucun jeton présenté deux fois", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    server.calls.length = 0;
    const locks = tabLocks();
    const tabs = [openPage(server, storage, { locks }), openPage(server, storage, { locks })];
    await Promise.all(tabs.map((tab) => tab.fetchState()));
    expect(server.sentTo("reprendre")).toHaveLength(1);
    expect(server.reused).toEqual([]);
    expect(tabs.map((tab) => tab.kept.list().length)).toEqual([1, 1]);
  });

  it("deux onglets rouvrent la même partie : un seul le fait", async () => {
    const { server, storage } = await setAside();
    const locks = tabLocks();
    const tabs = [openPage(server, storage, { locks }), openPage(server, storage, { locks })];
    const outcomes = await Promise.all(tabs.map((tab) => tab.kept.reopen(only(tab.kept.list()))));
    expect(outcomes).toEqual(["opened", "gone"]);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(server.reused).toEqual([]);
  });

  it("rouvrir sans réseau : rien ne change, et la fois d'après réussit", async () => {
    for (const cut of [500, "lost"] as const) {
      const { server, storage, page } = await setAside();
      server.cuts.set("grant_type=refresh_token", cut);
      expect(await page.kept.reopen(only(page.kept.list()))).toBe("failed");
      expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
      server.cuts.clear();
      expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
      expect(both(server, storage)).toEqual(["A", "B"]);
    }
  });

  it("une partie qui n'existe plus se dit, et ne ferme pas celle du moment", async () => {
    const { server, storage, page } = await setAside();
    server.players.delete("A");
    const game = only(page.kept.list());
    expect(await page.kept.reopen(game)).toBe("gone");
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(page.kept.list()).toHaveLength(1);
    page.kept.drop(game);
    expect(page.kept.list()).toEqual([]);
  });

  it("l'autre onglet se recharge si le joueur change, pas si sa session est renouvelée", () => {
    const { server } = twoGames();
    const changes = (before: string, ...after: readonly string[]): number => {
      const storage = shelf({ [SESSION_KEY]: before });
      let reloads = 0;
      openPage(server, storage, { onOtherPlayer: () => (reloads += 1) });
      for (const text of after) storage.setItem(SESSION_KEY, text);
      return reloads;
    };
    const session = (id: string) => JSON.stringify(server.issue(id));
    expect(changes(session("A"), session("B"))).toBe(1);
    expect(changes(session("A"), session("A"))).toBe(0);
    expect(changes(session("A"), "")).toBe(0);
    expect(changes(session("A"), "", session("B"))).toBe(1);
    expect(changes("", session("B"))).toBe(0);
    expect(changes("{abîmé", '{"access":"x","refresh":"y"}')).toBe(0);
  });

  it("rouvrir une partie pendant un transfert n'oublie pas celle qui vient d'être rangée", async () => {
    const { server, storage } = waitingAndKept();
    const locks = tabLocks();
    const page = openPage(server, storage, { locks });
    const release = server.hold(only(page.kept.list()).session.refresh);
    const reopened = page.kept.reopen(only(page.kept.list()));
    await page.fetchState();
    release();
    expect(await reopened).toBe("opened");
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
    expect(both(server, storage)).toEqual(["A", "B", "C"]);
  });

  it("une fois l'autre partie rouverte, rien ne part plus de cette page", async () => {
    const { server, page } = await setAside();
    expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
    const sent = server.calls.length;
    await expect(page.sendOrder("o1", PAINT)).rejects.toBeInstanceOf(SessionLostError);
    await expect(page.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    expect(server.calls.slice(sent)).toEqual([]);
    expect(page.session.lost()).toBe(false);
  });

  it("un ordre refusé en 401 pendant l'échange ne part pas dans l'autre partie", async () => {
    const { server, storage } = await setAside();
    const page = openPage(server, storage, { locks: tabLocks() });
    const game = only(page.kept.list());
    const release = server.hold(game.session.refresh);
    const reopened = page.kept.reopen(game);
    server.accesses.clear();
    const order = page.sendOrder("o1", PAINT);
    await answersIn();
    release();
    expect(await reopened).toBe("opened");
    await expect(order).rejects.toBeInstanceOf(SessionLostError);
    expect(server.sentTo("ordre").map(({ player }) => player)).toEqual([""]);
  });

  it("un lien ouvert pendant qu'un autre onglet renouvelle : la partie du lien reste", async () => {
    for (const locks of [tabLocks(), undefined]) {
      const { server, storage } = twoGames();
      await askLink(server, storage);
      const links = locks === undefined ? {} : { locks };
      const other = openPage(server, storage, links);
      const release = server.hold('"refresh_token":"R1"');
      server.accesses.clear();
      const visit = other.fetchState().catch((error: unknown) => error);
      await answersIn();
      const page = openPage(server, storage, { ...BACK, ...links });
      await answersIn();
      release();
      expect(await page.link).toBe("opened");
      await visit;
      expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
      await page.fetchState();
      expect(both(server, storage)).toEqual(["A", "B"]);
      if (locks !== undefined) expect(server.reused).toEqual([]);
    }
  });

  it("renoncer pendant l'ouverture : la partie du moment reste, l'autre se rouvre plus tard", async () => {
    const { server, storage, page } = await setAside();
    const game = only(page.kept.list());
    let isWanted = true;
    const release = server.hold(game.session.refresh);
    const reopened = page.kept.reopen(game, () => isWanted);
    page.kept.seen();
    isWanted = false;
    release();
    expect(await reopened).toBe("left");
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(only(page.kept.list()).told).toBe(true);
    expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(server.reused).toEqual([]);
  });

  it("une session perdue ne se range pas parmi les parties gardées", async () => {
    const { server, storage, page } = await setAside();
    server.players.delete("B");
    await expect(page.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    expect(page.session.lost()).toBe(true);
    expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
    const back = openPage(server, storage);
    expect((await back.fetchState()).state.seed).toBe(11);
    expect(back.kept.list()).toEqual([]);
  });
});

describe("ce que l'appareil garde (F-19)", () => {
  it("un stockage plein laisse la partie en attente : le jeu s'ouvre, rien n'est oublié", async () => {
    const { server, storage, page } = await arrived();
    storage.refuses.add(KEPT_KEY);
    expect((await page.fetchState()).state.seed).toBe(22);
    expect(server.playerIn(storage, PREVIOUS_KEY)).toBe("A");
    storage.refuses.clear();
    await openPage(server, storage).fetchState();
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(storage.getItem(PREVIOUS_KEY)).toBe("");
  });

  it("un stockage plein au moment de rouvrir : la partie du moment reste ouverte", async () => {
    for (const key of [KEPT_KEY, SESSION_KEY]) {
      const { server, storage, page } = await setAside();
      const game = only(page.kept.list());
      storage.refuses.add(key);
      expect(await page.kept.reopen(game)).toBe("full");
      expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
      storage.refuses.clear();
      expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
      expect(both(server, storage)).toEqual(["A", "B"]);
    }
  });

  it("un second lien sur un stockage plein ne remplace pas la partie en attente", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    server.add("C", { game: 33, harvests: 5, email: "eva@exemple.test" });
    await openPage(server, storage).account.recover("eva@exemple.test", "https://jeu.test");
    storage.refuses.add(KEPT_KEY);
    expect(await openPage(server, storage, BACK).link).toBe("failed");
    expect(server.playerIn(storage, PREVIOUS_KEY)).toBe("A");
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
  });

  it("un appareil qui refuse la session du lien garde celle d'avant, et la page aussi", async () => {
    const { server, storage } = twoGames();
    await askLink(server, storage);
    storage.refuses.add(SESSION_KEY);
    const page = openPage(server, storage, BACK);
    expect(await page.link).toBe("failed");
    storage.refuses.clear();
    expect((await page.fetchState()).state.seed).toBe(11);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
  });

  it("un appareil qui refuse la session en attente ouvre quand même le jeu", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    storage.refuses.add(PREVIOUS_KEY);
    expect((await page.fetchState()).state.seed).toBe(22);
    storage.refuses.clear();
    await openPage(server, storage).fetchState();
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(storage.getItem(PREVIOUS_KEY)).toBe("");
  });

  it("une session renouvelée que l'appareil refuse, puis l'attente vidée : une seule demande", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    const release = server.hold('"ancien"');
    storage.refuses.add(PREVIOUS_KEY);
    const visit = page.fetchState();
    await answersIn();
    storage.refuses.clear();
    release();
    await visit;
    expect(storage.getItem(PREVIOUS_KEY)).toBe("");
    await openPage(server, storage).fetchState();
    expect(server.sentTo("reprendre")).toHaveLength(1);
  });

  it("une session que l'appareil avait refusée ne recouvre pas la partie rouverte", async () => {
    const { server, storage, page } = await setAside();
    storage.refuses.add(SESSION_KEY);
    server.accesses.clear();
    await page.fetchState();
    storage.refuses.clear();
    expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
    await expect(page.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
    expect(both(server, storage)).toEqual(["A", "B"]);
  });

  it("une session refusée ici ne recouvre pas la partie rouverte dans un autre onglet", async () => {
    const { server, storage, page } = await setAside();
    storage.refuses.add(SESSION_KEY);
    server.accesses.clear();
    await page.fetchState();
    storage.refuses.clear();
    const other = openPage(server, storage);
    expect(await other.kept.reopen(only(other.kept.list()))).toBe("opened");
    await expect(page.fetchState()).rejects.toBeInstanceOf(SessionLostError);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
  });

  it("la fenêtre se ferme même si l'appareil refuse de noter qu'elle est lue", async () => {
    const { storage, page } = await setAside();
    storage.refuses.add(KEPT_KEY);
    page.kept.seen();
    const closed = page.kept.list();
    expect(only(closed).told).toBe(true);
    expect(page.kept.list()).toBe(closed);
    storage.refuses.clear();
    page.kept.keep({ access: "autre", refresh: "R" });
    expect(page.kept.list().map(({ told }) => told)).toEqual([false, false]);
  });

  it("une partie supprimée ne revient pas parmi les parties gardées", async () => {
    const { server, storage, page } = await setAside();
    const b = storage.getItem(SESSION_KEY) ?? "";
    const { refresh } = JSON.parse(b) as { refresh: string };
    const kept = JSON.parse(storage.getItem(KEPT_KEY) ?? "[]") as unknown[];
    const again = { session: JSON.parse(b) as unknown, since: START, told: true };
    storage.setItem(KEPT_KEY, JSON.stringify([again, ...kept]));
    expect(await page.community.deleteAccount()).toBe(true);
    expect(storage.getItem(KEPT_KEY)).not.toContain(refresh);
    expect(openPage(server, storage).kept.list()).toHaveLength(1);
    expect(both(server, storage)).toEqual(["A"]);
  });

  const moving = (storage: FakeShelf): void => {
    const session = { access: "partie", refresh: "partie" };
    writePending(storage, { code: "C".repeat(43), session, target: "https://origins27.com/" });
  };

  it("déménagement noté : la partie gardée n'est pas proposée, et revient ensuite", async () => {
    const { server, storage, page } = await setAside();
    const offered = offeredOf(page.kept);
    expect(offered.list()).toBe(page.kept.list());
    moving(storage);
    expect(offered.list()).toEqual([]);
    expect(offered.list()).toBe(offered.list());
    expect(page.kept.list()).toHaveLength(1);
    storage.setItem(MOVE_KEY, "");
    expect(only(offered.list())).toMatchObject({ since: START });
    expect(both(server, storage)).toEqual(["A", "B"]);
  });

  it.each([
    ["ancienne adresse", { former: true }],
    ["navigateur sans verrous", { locks: null }],
  ])("%s : la partie reste gardée, ni proposée ni rouverte", async (_, place) => {
    const { server, storage } = await setAside();
    const before = storage.getItem(KEPT_KEY);
    const { kept } = openPage(server, storage, place);
    expect(offeredOf(kept).list()).toEqual([]);
    expect(await kept.reopen(only(kept.list()))).toBe("left");
    expect(storage.getItem(KEPT_KEY)).toBe(before);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(both(server, storage)).toEqual(["A", "B"]);
  });

  it("une arrivée notée pendant l'ouverture : la partie gardée reste dans la liste", async () => {
    const { server, storage, page } = await setAside();
    const game = only(page.kept.list());
    const release = server.hold(game.session.refresh);
    const reopened = page.kept.reopen(game);
    await answersIn();
    expect(server.tokens.get(game.session.refresh)?.state).toBe("parent");
    writeArrival(storage, ARRIVING);
    release();
    expect(await reopened).toBe("left");
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(both(server, storage)).toEqual(["A", "B"]);
    expect(server.reused).toEqual([]);
  });

  it("l'arrivée soldée dans un autre onglet repropose la partie gardée", async () => {
    const { storage, page } = await setAside();
    const offered = offeredOf(page.kept);
    writeArrival(storage, ARRIVING);
    let seen = offered.list().length;
    offered.subscribe(() => (seen = offered.list().length));
    expect(seen).toBe(0);
    writeArrival(storage, null);
    expect(seen).toBe(1);
  });

  it("supprimer un compte n'efface pas la partie rouverte dans un autre onglet", async () => {
    const { server, storage, page } = await setAside();
    const other = openPage(server, storage);
    const release = server.hold('"confirm":true');
    const deleting = page.community.deleteAccount();
    expect(await other.kept.reopen(only(other.kept.list()))).toBe("opened");
    release();
    expect(await deleting).toBe(true);
    expect(server.playerIn(storage, SESSION_KEY)).toBe("A");
    expect(JSON.parse(storage.getItem(KEPT_KEY) ?? "null")).toEqual([]);
    expect(both(server, storage)).toEqual(["A"]);
  });

  it("compte supprimé pendant un déménagement noté : la partie gardée reste dans l'appareil", async () => {
    const { server, storage, page } = await setAside();
    moving(storage);
    expect(await page.community.deleteAccount()).toBe(true);
    storage.setItem(MOVE_KEY, "");
    expect(openPage(server, storage).kept.list()).toHaveLength(1);
    expect(both(server, storage)).toEqual(["A"]);
  });

  it("rouvrir une partie marque neufs les rapports arrivés depuis sa mise de côté", () => {
    const HOUR = 3_600_000;
    const { items, ...base } = shelf({ [SAVE_KEY]: "{}", [MAP_MEMORY_KEY]: '{"zone":1}' });
    const storage = { ...base, removeItem: (key: string) => items.delete(key) };
    saveReportsSeen(storage, 11 * HOUR);
    comeBackTo(storage, { since: 9 * HOUR });
    const attacks = [{ at: 8 * HOUR }, { at: 10 * HOUR }];
    expect(freshReports(attacks, readReportsSeen(storage))).toBe(1);
    expect(items.has(SAVE_KEY)).toBe(false);
    expect(items.has(MAP_MEMORY_KEY)).toBe(false);
  });

  it("une valeur absente, abîmée ou d'une autre forme ne casse rien", () => {
    const { server } = twoGames();
    for (const text of ["", "{abîmé", "12", "[null,1,{}]", '[{"session":{"access":"x"}}]']) {
      expect(openPage(server, shelf({ [KEPT_KEY]: text })).kept.list()).toEqual([]);
    }
    const session = { access: "sans-forme", refresh: "R" };
    const kept = openPage(server, shelf({ [KEPT_KEY]: JSON.stringify([{ session }]) })).kept.list();
    expect(kept).toEqual([{ session, since: 0, told: false }]);
  });

  it("un second lien ouvert avant la fin du transfert ne fait pas oublier la partie d'avant", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    server.add("C", { game: 33, harvests: 5, email: "eva@exemple.test" });
    await openPage(server, storage).account.recover("eva@exemple.test", "https://jeu.test");
    const other = openPage(server, storage, BACK);
    expect(await other.link).toBe("opened");
    expect((await other.fetchState()).state.seed).toBe(33);
    expect(both(server, storage)).toEqual(["A", "B", "C"]);
    expect(other.kept.list()).toHaveLength(2);
  });

  it("recommencer pendant un transfert en panne n'emporte pas l'autre partie", async () => {
    const { server, storage, page } = await arrived();
    await page.link;
    page.session.startOver();
    const fresh = openPage(server, storage);
    await fresh.fetchState();
    expect(fresh.kept.list()).toHaveLength(1);
    expect(both(server, storage)).toContain("A");
  });
});
