import { HEROES } from "@o27/data";
import { HERO_NEWS } from "@o27/data/hero-news";
import { createPlayer, heroCellsNeeded, partyOf, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { NOW, ORDER_ID, START, setup } from "./router-setup";
import { handleOrder, handleState } from "./service";
import * as war from "./war.fixture";

const ME = "10000000-0000-4000-8000-000000000001";
const OPEN = { orderId: ORDER_ID, order: { type: "openHeroChest", count: 1 } };
const MINUTE = 60_000;
const OWN = { level: 1, stars: 0, experience: 0 };
const NEWS = { name: "Glycomonas originis", hero: "heros-mosasaure", at: NOW - MINUTE };

function game(owned: PlayerState["heroes"]["owned"] = {}) {
  const t = setup();
  const born = createPlayer(7, START, NOW, { worldSeed: 27, slot: 4 });
  const heroes = {
    ...born.heroes,
    owned,
    arrival: 0,
    opened: HEROES.arrivalChests + HEROES.legendaryGuaranteed.every - 1,
    chests: 2,
  };
  const state: PlayerState = {
    ...born,
    heroes,
    tier: 9,
    organelles: { ...born.organelles, symbiosome: 1 },
    nextRaidAt: NOW + 1e9,
  };
  const put = (next: PlayerState): void => {
    t.states.set(ME, { etat: JSON.parse(serializeState(next)) as unknown, version: 1 });
  };
  put(state);
  const told = () =>
    t.db.argsOf("annoncer_heros") as { readonly p_joueur: string; readonly p_heros: string[] }[];
  return { t, state, put, told };
}

describe("un héros rare se dit à tout le monde du joueur (ADR 0291)", () => {
  it("le serveur constate le héros sorti du coffre, et l'ordre rejoué ne le redit pas", async () => {
    const { t, told } = game();
    expect(await t.post("ordre", OPEN)).toMatchObject({ body: { outcome: { ok: true } } });
    const owned = (t.states.get(ME)?.etat as PlayerState).heroes.owned;
    expect(told()).toEqual([
      {
        p_joueur: ME,
        p_saison: 1,
        p_heros: Object.keys(owned),
        p_garder_minutes: HERO_NEWS.keepMinutes,
        p_purger: HERO_NEWS.purge,
      },
    ]);
    expect(await t.post("ordre", OPEN)).toMatchObject({ body: { replayed: true } });
    await t.post("etat");
    expect(told()).toHaveLength(1);
  });

  it("deux envois en même temps du même ordre n'annoncent qu'une fois", async () => {
    const { t, told } = game();
    await Promise.all([t.post("ordre", OPEN), t.post("ordre", OPEN), t.post("etat")]);
    expect(told()).toHaveLength(1);
  });

  it("un second Légendaire ne se dit pas", async () => {
    const { t, told } = game({ "heros-mosasaure": OWN, "heros-megalodon": OWN });
    expect(await t.post("ordre", OPEN)).toMatchObject({ body: { outcome: { ok: true } } });
    expect(told()).toEqual([]);
  });

  it("rien de ce que l'appareil envoie ne fait une annonce", async () => {
    const { t, told } = game();
    await t.post("etat", { heroes: ["heros-megalodon"], annonce: "heros-megalodon" });
    await t.post("ordre", {
      orderId: ORDER_ID,
      order: { type: "harvest", taps: 1, hero: "heros-megalodon" },
      heroes: ["heros-megalodon"],
    });
    expect(told()).toEqual([]);
  });

  it.each(["fail", "breakDown"] as const)(
    "l'annonce en panne (%s) laisse l'ordre passer, et le journal ne nomme personne",
    async (how) => {
      const { t } = game();
      t.db[how]("annoncer_heros", { code: "23503", message: `joueur ${ME}`, details: ME });
      expect(await t.post("ordre", OPEN)).toMatchObject({
        status: 200,
        body: { outcome: { ok: true } },
      });
      await t.settle();
      expect(t.logs.map(String)).toEqual([
        "Error: Annonces des héros, annoncer_heros en panne (23503)",
      ]);
    },
  );

  it("un héros formé par les essences d'un combat se dit, pour chaque camp que le serveur écrit", async () => {
    const hero = "heros-mosasaure";
    const close = (state: PlayerState): PlayerState => ({
      ...state,
      heroes: {
        ...state.heroes,
        cells: { ...state.heroes.cells, [hero]: heroCellsNeeded(hero) - 1 },
      },
    });
    const { deps, time, repo, bob0 } = await war.world(war.SEASON, null, {
      alice: close,
      bob: war.AS_BORN,
    });
    const seen: string[] = [];
    const gained: string[] = [];
    const watched = {
      ...deps,
      onWritten: (player: string, before: PlayerState, after: PlayerState) => {
        seen.push(player);
        const isNew = before.heroes.owned[hero] === undefined && after.heroes.owned[hero];
        if (isNew) gained.push(player);
      },
    };
    const order = (n: number, body: object) =>
      handleOrder(watched, war.ALICE, { orderId: war.id(n), order: body });
    await order(1, { type: "followHero", hero });
    const rival = `o:${String(bob0.slot)}`;
    await order(2, { type: "sendRaid", rival, party: partyOf({ hunter: 60 }) });
    const raid = (await war.stateOf(repo, war.ALICE)).sorties.find(({ type }) => type === "raid");
    if (raid?.type !== "raid") throw new Error("attaque attendue");
    time.now = raid.resolveAt;
    seen.length = 0;
    await handleState(watched, war.BOB);
    expect(seen).toEqual([war.ALICE, war.BOB, war.BOB]);
    time.now = raid.returnsAt;
    await handleState(watched, war.ALICE);
    expect(gained).toEqual([war.ALICE]);
  });
});

describe("les annonces partent avec la foule, une lecture par minute et par monde", () => {
  const crowdOf = (reply: { readonly body: unknown }) =>
    (reply.body as { state: { crowd: { heroNews?: unknown } } }).state.crowd;

  it("le nom, le héros et l'heure, rien d'autre", async () => {
    const t = setup();
    t.db.answer("lire_annonces_heros", () => [{ ...NEWS, joueur: ME, place: 4, niveau: 3 }]);
    expect(crowdOf(await t.post("etat")).heroNews).toEqual([NEWS]);
    await t.post("etat", null, "COMPTE");
    await t.post("etat");
    expect(t.db.argsOf("lire_annonces_heros")).toEqual([
      { p_saison: 1, p_monde: 1, p_minutes: HERO_NEWS.keepMinutes, p_limite: HERO_NEWS.read },
    ]);
  });

  it("le nom choisi arrive tel quel ; une annonce sans nom ne part pas", async () => {
    const t = setup();
    const named = { ...NEWS, name: "Nautile 27" };
    t.db.answer("lire_annonces_heros", () => [named, { ...NEWS, name: null }]);
    expect(crowdOf(await t.post("etat")).heroNews).toEqual([named]);
  });

  it("chaque monde a les siennes", async () => {
    const t = setup();
    t.worlds.set(ME, 2);
    t.db.answer("lire_annonces_heros", (args) => (args.p_monde === 2 ? [NEWS] : []));
    expect(crowdOf(await t.post("etat")).heroNews).toEqual([NEWS]);
    expect(crowdOf(await t.post("etat", null, "COMPTE"))).not.toHaveProperty("heroNews");
  });

  it("une annonce de dix minutes ne part plus, même gardée en mémoire", async () => {
    const t = setup();
    const at = NOW - HERO_NEWS.keepMinutes * MINUTE + 1000;
    t.db.answer("lire_annonces_heros", () => [{ ...NEWS, at }]);
    expect(crowdOf(await t.post("etat")).heroNews).toHaveLength(1);
    t.time.now += 1000;
    expect(crowdOf(await t.post("etat"))).not.toHaveProperty("heroNews");
    expect(t.db.argsOf("lire_annonces_heros")).toHaveLength(1);
  });

  it.each(["fail", "breakDown"] as const)(
    "en panne (%s), la foule arrive quand même",
    async (how) => {
      const t = setup();
      t.db[how]("lire_annonces_heros", { code: "57014", message: "délai" });
      const reply = await t.post("etat");
      expect(reply.status).toBe(200);
      expect(crowdOf(reply)).toMatchObject({ cards: [{ slot: 41 }] });
      expect(t.logs.map(String)).toEqual([
        "Error: Annonces des héros, lire_annonces_heros en panne (57014)",
      ]);
    },
  );
});
