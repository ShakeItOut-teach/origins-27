import { describe, expect, it } from "vitest";
import { changesPlayer, KEPT_KEY } from "./keptGames";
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
    const [a, renewed, b] = ["A", "A", "B"].map((id) => JSON.stringify(server.issue(id)));
    expect(changesPlayer(a ?? "", b ?? "")).toBe(true);
    expect(changesPlayer(a ?? "", renewed ?? "")).toBe(false);
    expect(changesPlayer(a ?? "", "")).toBe(false);
    expect(changesPlayer(null, b ?? "")).toBe(false);
    expect(changesPlayer("{abîmé", '{"access":"x","refresh":"y"}')).toBe(false);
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
      expect(await page.kept.reopen(game)).toBe("failed");
      expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
      storage.refuses.clear();
      expect(await page.kept.reopen(only(page.kept.list()))).toBe("opened");
      expect(both(server, storage)).toEqual(["A", "B"]);
    }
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
