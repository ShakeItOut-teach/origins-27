import { DAY_MS, SAVE_VERSION, createPlayer, partyOf, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { BOB, ORDER_ID, START, setup } from "./router-setup";

const ME = "10000000-0000-4000-8000-000000000001";
const { calendar, prizes } = BALANCE.contest;
const END = START + ((calendar.openings[2] ?? 0) - 1) * DAY_MS;
const [first, second] = prizes.rewards;
const EVE = END - 1000;
const MORE_THAN_ME = 900_000_000;
const OPEN = (index: number, orderId = ORDER_ID) => ({
  ...{ orderId, order: { type: "openReward", index } },
});

interface Moment {
  readonly start: number;
  readonly end: number;
  readonly week: number;
}

const POWER: Moment = { start: START, end: END, week: 1 };

function former(state: PlayerState): unknown {
  const save = JSON.parse(serializeState(state)) as Record<string, unknown>;
  const energy = state.energy / BALANCE.energy.perPoint;
  return { ...save, version: 52, energy, contest: { week: state.contest?.week, base: 0 } };
}

function game(
  rival: Readonly<Record<string, unknown>>,
  { start, end, week }: Moment = POWER,
  written = (state: PlayerState): unknown => JSON.parse(serializeState(state)),
) {
  const t = setup();
  t.seasons.splice(0, 1, { id: 1, debut: new Date(start).toISOString(), graine: 27 });
  t.db.answer("lire_foule_du_monde", () => ({ cards: [{ ...BOB, ...rival }], taken: {} }));
  const born = createPlayer(7, start, end - 1000, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...born,
    tier: 7,
    contest: { week, base: 0 },
    organelles: { ...born.organelles, nucleus: 9, mitochondrion: 9, vacuole: 9 },
    resources: { ...born.resources, sugar: 1e15 },
    troops: partyOf({ hunter: 500_000 }),
    shieldUntil: end + 30 * DAY_MS,
    nextRaidAt: end + 30 * DAY_MS,
  };
  t.states.set(ME, { etat: written(state), version: 1 });
  t.time.now = end + 1000;
  const saved = () => t.states.get(ME)?.etat as PlayerState;
  const won = () => saved().chests.find(({ kind }) => kind === "contest");
  return { t, saved, won };
}

describe("le concours jugé par le serveur (ADR 0259)", () => {
  const away = (contest: number) => ({ week: 1, contest, seenAt: EVE - contest });

  it("le premier trouve dix coffres de héros dans son coffre, une seule fois", async () => {
    const { t, saved } = game(away(0));
    expect((await t.post("etat")).status).toBe(200);
    expect((await t.post("etat")).status).toBe(200);
    const won = saved().chests.filter(({ kind }) => kind === "contest");
    expect(won).toHaveLength(1);
    expect(won[0]).toMatchObject({ at: END, level: 1, boosts: first?.boosts, heroChests: 10 });

    const before = saved();
    const index = before.chests.findIndex(({ kind }) => kind === "contest");
    for (let sent = 0; sent < 2; sent += 1) {
      const reply = await t.post("ordre", OPEN(index));
      expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
      expect(saved().heroes.chests).toBe(before.heroes.chests + 10);
      expect(saved().boostMs).toBe(
        before.boostMs + (first?.boosts ?? 0) * BALANCE.boost.minutes * 60_000,
      );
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
    expect(won()).toMatchObject({ level: 2, boosts: second?.boosts, heroChests: 8 });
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
    const away = { week: 1, contest: MORE_THAN_ME, seenAt: EVE };
    expect(await comeBackAfter(away)).toMatchObject({ level: 2, boosts: second?.boosts });
  });

  it("revenu le premier, il passe devant aussi : attendre ne rapporte rien", async () => {
    const back = { week: 2, contest: 0, ended: { 1: MORE_THAN_ME }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 2, boosts: second?.boosts });
  });

  it("un rival meilleur, revenu le premier, ne laisse ni son rang ni ses coffres (ADR 0259)", async () => {
    const { t, saved, won } = game({
      ...{ week: 2, contest: 0, ended: { 1: MORE_THAN_ME }, seenAt: END + 500 },
    });
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ level: 2, heroChests: 8 });
    const { chests, heroes } = saved();
    await t.post("ordre", OPEN(chests.findIndex(({ kind }) => kind === "contest")));
    expect(saved().heroes.chests).toBe(heroes.chests + 8);
  });

  it("revenu le premier avec une progression plus petite, il reste derrière", async () => {
    const back = { week: 2, contest: MORE_THAN_ME, ended: { 1: 1 }, seenAt: END + 500 };
    expect(await comeBackAfter(back)).toMatchObject({ level: 1, boosts: first?.boosts });
  });
});

describe("les concours de trois jours, par le serveur (ADR 0271)", () => {
  const DECEMBER = Date.UTC(2026, 11, 22, 15, 54);
  const CURRENT: Moment = { start: DECEMBER, end: Date.UTC(2027, 0, 1, 15, 54), week: 1 };
  const LAST: Moment = { start: START, end: START + (SEASON_DAYS - 1) * DAY_MS, week: 7 };

  it("une partie écrite avant la mise en ligne finit son concours le 1er janvier, aux anciens lots", async () => {
    const { t, saved, won } = game({ week: 1, contest: 0, seenAt: CURRENT.end }, CURRENT, former);
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ at: CURRENT.end, level: 1, boosts: 10, heroChests: 10 });
    expect(saved()).toMatchObject({
      ...{ version: SAVE_VERSION, contest: { week: 2 }, energy: BALANCE.energy.max },
    });
  });

  it("un humain déjà passé au concours suivant garde sa place dans celui qui finit", async () => {
    const back = { week: 2, contest: 0, ended: { 1: MORE_THAN_ME }, seenAt: CURRENT.end + 500 };
    const { t, won } = game(back, CURRENT, former);
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ level: 2, boosts: 6, heroChests: 8 });
  });

  it("le jour de repos : le dernier lot est payé, et la vitrine passe au numéro suivant", async () => {
    const back = { week: 8, contest: 0, ended: { 7: MORE_THAN_ME }, seenAt: LAST.end + 500 };
    const { t, saved, won } = game(back, LAST);
    expect((await t.post("etat")).status).toBe(200);
    expect(won()).toMatchObject({ level: 2, boosts: second?.boosts, heroChests: 8 });
    expect(saved().contest).toBeNull();
    await t.settle();
    const [shown] = t.db.argsOf("montrer_vitrine");
    expect(shown).toMatchObject({ p_carte: { week: 8, contest: 0 } });
  });
});
