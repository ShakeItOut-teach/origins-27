import {
  SAVE_VERSION,
  DAY_MS,
  MICRO,
  advance,
  allianceToday,
  createPlayer,
  deserializeState,
  donationCost,
  donationsPerDay,
  techThreshold,
  serializeState,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, DONATION_COUNT_MAX, GESTURE_KEEP_DAYS, GESTURE_MAX } from "@o27/data";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const DONE = { status: "done", outcome: { ok: true } };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function served(sugar = 100_000) {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const state: PlayerState = {
    ...born,
    tier: 9,
    resources: { sugar: sugar * MICRO, bricks: 100_000 * MICRO, proteins: 0 },
    shieldUntil: AT + 5 * DAY_MS,
    nextRaidAt: AT + 30 * DAY_MS,
  };
  const t = setup();
  t.time.now = AT;
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  const donate = async (n: number, more: object = {}) =>
    (
      await t.post("ordre", {
        orderId: id(n),
        order: { type: "donate", tech: "membrane", ...more },
      })
    ).body;
  const kept = (): PlayerState =>
    deserializeState(JSON.stringify(t.states.get(PLAYER)?.etat ?? null));
  return { t, donate, kept };
}

function counted(gestures: Readonly<Record<string, number>>) {
  return {
    p_jour: new Date(AT).toISOString().slice(0, 10),
    p_palier: 9,
    p_gestes: gestures,
    p_plafond: GESTURE_MAX,
    p_garder_jours: GESTURE_KEEP_DAYS,
  };
}

describe("les deux recherches de l'entraide, par le serveur (ADR 0201)", () => {
  function former() {
    const { t, kept } = served();
    const state = advance(kept(), AT).state;
    if (state.alliance === null) throw new Error("alliance attendue");
    const officer = { ...state.alliance, points: BALANCE.alliance.officerPoints };
    const saved = JSON.parse(serializeState({ ...state, alliance: officer })) as {
      alliance: { tech: Record<string, number> };
    };
    delete saved.alliance.tech.donations;
    delete saved.alliance.tech.helping;
    t.states.set(PLAYER, { etat: { ...saved, version: 40 }, version: 1 });
    const send = async (n: number, order: object) =>
      (await t.post("ordre", { orderId: id(n), order })).body;
    return { t, kept, send };
  }

  it("une partie d'avant les reçoit au niveau zéro, et son premier don passe", async () => {
    for (const tech of ["donations", "helping"] as const) {
      const { kept, send } = former();
      expect(kept().alliance?.tech[tech]).toBe(0);
      const order = { type: "donate", tech, count: 3 };
      expect(await send(1, order)).toMatchObject(DONE);
      const once = kept();
      expect(once.version).toBe(SAVE_VERSION);
      expect(once.alliance?.tech[tech]).toBeGreaterThan(0);
      expect(allianceToday(once).donations).toBe(3);
      expect(await send(1, order)).toMatchObject({ replayed: true });
      expect(kept()).toEqual(once);
    }
  });

  it("un officier les conseille ; un nom inconnu est refusé par le schéma", async () => {
    const { kept, send } = former();
    expect(await send(1, { type: "recommend", tech: "helping" })).toMatchObject(DONE);
    expect(kept().alliance?.recommended).toBe("helping");
    expect(await send(2, { type: "donate", tech: "embassy" })).toEqual({ status: "invalid" });
  });

  it("un membre d'un site resté ouvert donne toujours à une recherche d'avant (C-16)", async () => {
    const { kept, send } = former();
    expect(await send(1, { type: "donate", tech: "membrane" })).toMatchObject(DONE);
    expect(allianceToday(kept()).donations).toBe(1);
  });
});

describe("donner plusieurs fois, par le serveur (ADR 0203)", () => {
  it("un seul ordre fait le lot, le prix et les crédits compris", async () => {
    const { donate, kept } = served();
    expect(await donate(1, { count: 6 })).toMatchObject(DONE);
    const after = kept();
    expect(allianceToday(after).donations).toBe(6);
    expect(after.alliance?.credits).toBe(allianceToday(after).donationCredits);
    expect(after.resources.sugar).toBe(100_000 * MICRO - 6 * donationCost().sugar);
    expect(after.resources.bricks).toBe(100_000 * MICRO - 6 * donationCost().bricks);
  });

  it("un site resté ouvert, qui ne dit pas combien, donne toujours une fois (C-16)", async () => {
    const { donate, kept } = served();
    expect(await donate(1)).toMatchObject(DONE);
    expect(allianceToday(kept()).donations).toBe(1);
  });

  it("le même ordre renvoyé ne donne pas deux fois", async () => {
    const { t, donate, kept } = served();
    await donate(1, { count: 4 });
    const once = kept();
    expect(await donate(1, { count: 4 })).toMatchObject({ ...DONE, replayed: true });
    expect(kept()).toEqual(once);
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toHaveLength(1);
  });

  it("un nombre absurde ne passe pas la porte", async () => {
    const { donate, kept } = served();
    let n = 0;
    for (const count of [0, -3, 1.5, "4", null, DONATION_COUNT_MAX + 1]) {
      n += 1;
      expect(await donate(n, { count }), String(count)).toEqual({ status: "invalid" });
    }
    expect(await donate(50, { count: 2, free: true })).toEqual({ status: "invalid" });
    expect(kept().alliance).toBeNull();
  });

  it("un don de trop, ou trop cher : refusé en entier, rien n'est pris ni compté", async () => {
    const poor = served(350);
    expect(await poor.donate(1, { count: 4 })).toMatchObject({
      outcome: { ok: false, error: "insufficient" },
    });
    expect(poor.kept().alliance?.donations ?? 0).toBe(0);
    const { t, donate, kept } = served();
    const most = donationsPerDay(advance(kept(), AT).state);
    expect(await donate(1, { count: most + 1 })).toMatchObject({
      outcome: { ok: false, error: "donationsDone" },
    });
    expect(await donate(2, { count: most })).toMatchObject(DONE);
    expect(allianceToday(kept()).donations).toBe(most);
    expect(await donate(3)).toMatchObject({ outcome: { ok: false, error: "donationsDone" } });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toHaveLength(1);
  });

  it("compte les ordres d'un don, les lots, et le nombre donné (C-17)", async () => {
    const { t, donate } = served();
    await donate(1);
    await donate(2, { count: 1 });
    await donate(3, { count: 7 });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([
      counted({ donationOne: 1, donationsGiven: 1 }),
      counted({ donationOne: 1, donationsGiven: 1 }),
      counted({ donationMany: 1, donationsGiven: 7 }),
    ]);
  });

  it("compte à part les dons à Dons généreux et à Entraide vive (C-17)", async () => {
    const { t, donate } = served();
    await donate(1, { tech: "donations" });
    await donate(2, { tech: "donations", count: 4 });
    await donate(3, { tech: "helping" });
    await donate(4, { tech: "helping", count: 3 });
    await donate(5, { tech: "membrane", count: 2 });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([
      counted({ donationOne: 1, donationsGiven: 1, givenToDonations: 1 }),
      counted({ donationMany: 1, donationsGiven: 4, givenToDonations: 4 }),
      counted({ donationOne: 1, donationsGiven: 1, givenToHelping: 1 }),
      counted({ donationMany: 1, donationsGiven: 3, givenToHelping: 3 }),
      counted({ donationMany: 1, donationsGiven: 2 }),
    ]);
  });

  it("le plus grand lot d'un jour tient dans la borne de l'ordre et dans celle du compte", () => {
    const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
    const landed: PlayerState = { ...born, tier: 9, apex: { endsAt: AT - DAY_MS, place: 3 } };
    const { alliance } = advance(landed, AT).state;
    if (alliance === null) throw new Error("alliance attendue");
    const donations = techThreshold(BALANCE.alliance.tech.maxLevel);
    const tech = { ...alliance.tech, donations };
    const most = donationsPerDay({ ...landed, alliance: { ...alliance, tech } });
    expect(most).toBe(30);
    expect(most).toBeLessThanOrEqual(Math.min(DONATION_COUNT_MAX, GESTURE_MAX));
  });
});
