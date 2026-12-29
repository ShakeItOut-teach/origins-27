import {
  DAY_MS,
  createPlayer,
  leagueGain,
  ranking,
  readCrowd,
  serializeState,
  withCrowd,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { BOB, JSON_HEADERS, NOW, ORDER_ID, START, setup } from "./router-setup";

describe("minuit sans la foule (ADR 0015, ADR 0250)", () => {
  const ME = "10000000-0000-4000-8000-000000000001";
  const MIDNIGHT = START + 4 * DAY_MS;
  const GIANT = { ...BOB, scores: { ...BOB.scores, power: 9_000_000 } };
  const ORDER = { orderId: ORDER_ID, order: { type: "harvest", taps: 3 } };

  function strongGame() {
    const t = setup();
    t.db.answer("lire_foule_du_monde", () => ({ cards: [GIANT], taken: {} }));
    const born = createPlayer(7, START, NOW, { worldSeed: 27, slot: 4 });
    const state: PlayerState = {
      ...born,
      tier: 7,
      organelles: { ...born.organelles, nucleus: 90, mitochondrion: 90, vacuole: 90 },
      shieldUntil: NOW + 30 * DAY_MS,
      nextRaidAt: NOW + 30 * DAY_MS,
    };
    t.states.set(ME, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
    const chests = () =>
      (t.states.get(ME)?.etat as Pick<PlayerState, "chests">).chests.filter(
        ({ kind }) => kind === "league",
      );
    return { t, state, chests };
  }

  function paid(state: PlayerState, cards: readonly object[]) {
    const eve = { ...withCrowd(state, readCrowd({ cards })), now: MIDNIGHT - 1 };
    const { league, ...loot } = leagueGain(ranking(eve, "power"));
    return { level: league, ...loot };
  }

  it("l'humain de cette partie change bien le rang, donc le coffre de minuit", () => {
    const { state } = strongGame();
    expect(ranking(state, "power").mine.rank).toBe(1);
    expect(ranking(withCrowd(state, readCrowd({ cards: [GIANT] })), "power").mine.rank).toBe(2);
    expect(paid(state, [GIANT])).not.toEqual(paid(state, []));
  });

  it.each([
    ["etat", "lire_foule_du_monde"],
    ["etat", "monde_de"],
    ["ordre", "lire_foule_du_monde"],
    ["ordre", "monde_de"],
  ])(
    "/%s, %s en panne : 500 et rien d'écrit ; la visite suivante paie ce minuit une seule fois",
    async (route, broken) => {
      const { t, state, chests } = strongGame();
      t.time.now = MIDNIGHT + 3_600_000;
      const failure = { message: "foule" };
      t.db.fail(broken, failure);
      const refused = await t.post(route, route === "ordre" ? ORDER : null);
      expect(refused).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
      expect(t.states.get(ME)?.version).toBe(1);
      expect(chests()).toEqual([]);
      expect(t.logs).toContainEqual(failure);

      t.db.answer("monde_de", () => 1);
      t.db.answer("lire_foule_du_monde", () => ({ cards: [GIANT], taken: {} }));
      expect((await t.post(route, route === "ordre" ? ORDER : null)).status).toBe(200);
      expect((await t.post("etat")).status).toBe(200);
      expect(chests()).toHaveLength(1);
      expect(chests()[0]).toMatchObject({ at: MIDNIGHT, ...paid(state, [GIANT]) });
    },
  );

  it.each([[null], [{ taken: {} }], [[]], [{ cards: null }]])(
    "une foule sans vitrines lisibles compte comme une panne (%j)",
    async (answer) => {
      const { t, chests } = strongGame();
      t.db.answer("lire_foule_du_monde", () => answer);
      expect((await t.post("etat")).status).toBe(200);
      expect((await t.post("etat")).status).toBe(200);
      expect(t.db.argsOf("lire_foule_du_monde")).toHaveLength(2);
      expect(t.logs.map(String)).toEqual(
        Array(2).fill("Error: Réponse illisible de la base : lire_foule_du_monde"),
      );

      t.time.now = MIDNIGHT + 3_600_000;
      const version = t.states.get(ME)?.version;
      expect((await t.post("etat")).status).toBe(500);
      expect(t.states.get(ME)?.version).toBe(version);
      expect(chests()).toEqual([]);
    },
  );

  it("le même jour, la partie se joue sans la foule, jusqu'à la dernière seconde", async () => {
    const { t, chests } = strongGame();
    t.db.fail("lire_foule_du_monde", { message: "foule" });
    t.time.now = MIDNIGHT - 1;
    expect((await t.post("etat")).status).toBe(200);
    expect((await t.post("ordre", ORDER)).status).toBe(200);
    expect(chests()).toEqual([]);
    t.time.now = MIDNIGHT;
    expect((await t.post("etat")).status).toBe(500);
  });
});
