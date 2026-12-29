import { DAY_MS, createPlayer, partyOf, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { BOB, START, setup } from "./router-setup";

describe("le concours fini, jugé au retour du joueur (ADR 0261)", () => {
  const ME = "10000000-0000-4000-8000-000000000001";
  const END = START + BALANCE.contest.days * DAY_MS;
  const EVE = END - 1000;
  const MORE_THAN_ME = 900_000_000;

  async function comeBackAfter(rival: Readonly<Record<string, unknown>>) {
    const t = setup();
    t.db.answer("lire_foule_du_monde", () => ({ cards: [{ ...BOB, ...rival }], taken: {} }));
    const born = createPlayer(7, START, EVE, { worldSeed: 27, slot: 4 });
    const state: PlayerState = {
      ...born,
      tier: 7,
      contest: { week: 0, base: 0 },
      organelles: { ...born.organelles, nucleus: 9, mitochondrion: 9, vacuole: 9 },
      troops: partyOf({ hunter: 500_000 }),
      resources: { ...born.resources, sugar: 1e15 },
      shieldUntil: END + 30 * DAY_MS,
      nextRaidAt: END + 30 * DAY_MS,
    };
    t.states.set(ME, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
    t.time.now = END + 1000;
    expect((await t.post("etat")).status).toBe(200);
    const saved = t.states.get(ME)?.etat as PlayerState;
    return saved.chests.find(({ kind }) => kind === "contest");
  }

  it("un humain pas encore revenu, qui a plus progressé, passe devant", async () => {
    const away = { week: 0, contest: MORE_THAN_ME, seenAt: EVE };
    expect(await comeBackAfter(away)).toMatchObject({ level: 2, boosts: 6 });
  });

  it("revenu le premier, il passe devant aussi : attendre ne rapporte rien", async () => {
    const back = { week: 1, contest: 0, ended: { 0: MORE_THAN_ME }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 2, boosts: 6 });
  });

  it("revenu le premier avec une progression plus petite, il reste derrière", async () => {
    const back = { week: 1, contest: MORE_THAN_ME, ended: { 0: 1 }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 1, boosts: 10 });
  });
});
