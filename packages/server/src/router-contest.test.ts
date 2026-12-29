import { DAY_MS, createPlayer, partyOf, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { BOB, ORDER_ID, START, setup } from "./router-setup";

const ME = "10000000-0000-4000-8000-000000000001";
const END = START + BALANCE.contest.days * DAY_MS;
const EVE = END - 1000;
const MORE_THAN_ME = 900_000_000;
const OPEN = (index: number, orderId = ORDER_ID) => ({
  ...{ orderId, order: { type: "openReward", index } },
});

function game(rival: Readonly<Record<string, unknown>>) {
  const t = setup();
  t.db.answer("lire_foule_du_monde", () => ({ cards: [{ ...BOB, ...rival }], taken: {} }));
  const born = createPlayer(7, START, EVE, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...born,
    tier: 7,
    contest: { week: 0, base: 0 },
    organelles: { ...born.organelles, nucleus: 9, mitochondrion: 9, vacuole: 9 },
    resources: { ...born.resources, sugar: 1e15 },
    troops: partyOf({ hunter: 500_000 }),
    shieldUntil: END + 30 * DAY_MS,
    nextRaidAt: END + 30 * DAY_MS,
  };
  t.states.set(ME, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  t.time.now = END + 1000;
  const saved = () => t.states.get(ME)?.etat as PlayerState;
  const won = () => saved().chests.find(({ kind }) => kind === "contest");
  return { t, saved, won };
}

describe("le concours de la semaine jugé par le serveur (ADR 0259)", () => {
  const away = (contest: number) => ({ week: 0, contest, seenAt: EVE - contest });

  it("le premier trouve dix coffres de héros dans son coffre, une seule fois", async () => {
    const { t, saved } = game(away(0));
    expect((await t.post("etat")).status).toBe(200);
    expect((await t.post("etat")).status).toBe(200);
    const won = saved().chests.filter(({ kind }) => kind === "contest");
    expect(won).toHaveLength(1);
    expect(won[0]).toMatchObject({ at: END, level: 1, boosts: 10, heroChests: 10 });

    const before = saved();
    const index = before.chests.findIndex(({ kind }) => kind === "contest");
    for (let sent = 0; sent < 2; sent += 1) {
      const reply = await t.post("ordre", OPEN(index));
      expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
      expect(saved().heroes.chests).toBe(before.heroes.chests + 10);
      expect(saved().boostMs).toBe(before.boostMs + 10 * BALANCE.boost.minutes * 60_000);
      expect(saved().resources.sugar).toBeGreaterThanOrEqual(won[0]?.sugar ?? Infinity);
      expect(saved().chests.some(({ kind }) => kind === "contest")).toBe(false);
    }
    await t.settle();
    const notes = t.db.argsOf("noter_heros_lot").map((args) => JSON.stringify(args));
    expect(notes.filter((note) => note.includes('"chests:contest":10'))).toHaveLength(1);
  });

  it("un humain qui a plus progressé passe devant : huit coffres", async () => {
    const { t, won } = game(away(MORE_THAN_ME));
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ level: 2, boosts: 6, heroChests: 8 });
  });

  it("sans pouvoir lire les autres humains, rien n'est jugé ni écrit", async () => {
    const { t, saved } = game(away(0));
    t.db.fail("lire_foule_du_monde", { message: "foule" });
    expect((await t.post("etat")).status).toBe(500);
    expect(saved().chests).toEqual([]);
    expect(t.states.get(ME)?.version).toBe(1);
  });
});

describe("le concours fini, jugé au retour du joueur (ADR 0261)", () => {
  async function comeBackAfter(rival: Readonly<Record<string, unknown>>) {
    const { t, won } = game(rival);
    expect((await t.post("etat")).status).toBe(200);
    return won();
  }

  it("un humain pas encore revenu, qui a plus progressé, passe devant", async () => {
    const away = { week: 0, contest: MORE_THAN_ME, seenAt: EVE };
    expect(await comeBackAfter(away)).toMatchObject({ level: 2, boosts: 6 });
  });

  it("revenu le premier, il passe devant aussi : attendre ne rapporte rien", async () => {
    const back = { week: 1, contest: 0, ended: { 0: MORE_THAN_ME }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 2, boosts: 6 });
  });

  it("un rival meilleur, revenu le premier, ne laisse ni son rang ni ses coffres (ADR 0259)", async () => {
    const { t, saved, won } = game({
      ...{ week: 1, contest: 0, ended: { 0: MORE_THAN_ME }, seenAt: END + 500 },
    });
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ level: 2, heroChests: 8 });
    const { chests, heroes } = saved();
    await t.post("ordre", OPEN(chests.findIndex(({ kind }) => kind === "contest")));
    expect(saved().heroes.chests).toBe(heroes.chests + 8);
  });

  it("revenu le premier avec une progression plus petite, il reste derrière", async () => {
    const back = { week: 1, contest: MORE_THAN_ME, ended: { 0: 1 }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 1, boosts: 10 });
  });
});
