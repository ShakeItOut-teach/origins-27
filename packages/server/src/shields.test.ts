import {
  firstSortie,
  humanCard,
  humansBySlot,
  oceanRivals,
  partyOf,
  serializeState,
} from "@o27/core";
import type { Crowd, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { INFO, setup } from "./router-setup";
import { createCrowdCache } from "./season";
import { handleOrder, handleState } from "./service";
import { ALICE, AS_BORN, BOB, NOW, SEASON, id, stateOf, world } from "./war.fixture";

const HOUR = 3_600_000;
const NIGHT = BALANCE.rivals.night.hours * HOUR;
const minuteOf = (at: number): number => Math.floor((at % (24 * HOUR)) / 60_000);
const IN_TWO_HOURS = NOW + 2 * HOUR;
const nightly = (state: PlayerState): PlayerState => ({
  ...state,
  nightStart: minuteOf(IN_TWO_HOURS),
});

async function ocean(dressBob = AS_BORN) {
  const made = await world(SEASON, null, { alice: AS_BORN, bob: dressBob });
  const { repo, time, bob0 } = made;
  const db = createFakeDb();
  const logs: unknown[] = [];
  const shown = new Map<number, unknown>([[bob0.slot, humanCard(bob0)]]);
  const guards = new Map<number, unknown>();
  db.answer("monde_de", () => 1);
  db.answer("lire_palmares", () => []);
  db.answer("lire_annonces_heros", () => []);
  db.answer("lire_foule_du_monde", () => ({
    cards: [...shown.values()],
    gardes: Object.fromEntries(guards),
  }));
  const cache = createCrowdCache(
    db,
    () => time.now,
    (error) => logs.push(error),
  );
  const crowd = async (): Promise<Crowd> => {
    const row = JSON.parse(serializeState(await stateOf(repo, BOB))) as Record<string, unknown>;
    const { shieldUntil, nightStart, nightOffUntil } = row;
    guards.set(bob0.slot, { shieldUntil, nightStart, nightOffUntil });
    return cache.read(1, ALICE);
  };
  const deps = { ...made.deps, crowd };
  let orders = 0;
  const raid = async (player: string, rival: string, hunters: number) => {
    orders += 1;
    const party = partyOf({ hunter: hunters });
    const order = { type: "sendRaid", rival, party };
    const reply = await handleOrder(deps, player, { orderId: id(orders), order });
    if (reply.status !== "done") throw new Error("réponse attendue");
    return reply.outcome;
  };
  const shield = async (): Promise<number> =>
    humansBySlot({ ...made.alice0, crowd: await crowd() }).get(bob0.slot)?.shield ?? -1;
  const target = `o:${String(bob0.slot)}`;
  const agrees = async (): Promise<number> => {
    const end = await shield();
    const outcome = await raid(ALICE, target, 1);
    expect(outcome).toMatchObject(end > time.now ? { ok: false, error: "shielded" } : { ok: true });
    return end;
  };
  return { ...made, deps, db, logs, raid, shield, agrees, target };
}

describe("la protection vue des autres, à la seconde du refus d'attaque (ADR 0282)", () => {
  it("une nuit commencée après son départ se voit, jusqu'à sa fin", async () => {
    const t = await ocean(nightly);
    expect(await t.shield()).toBe(0);
    t.time.now = IN_TWO_HOURS - 1;
    expect(await t.shield()).toBe(0);
    t.time.now = IN_TWO_HOURS;
    expect(await t.agrees()).toBe(IN_TWO_HOURS + NIGHT);
    t.time.now = IN_TWO_HOURS + NIGHT - 1;
    expect(await t.agrees()).toBe(IN_TWO_HOURS + NIGHT);
    t.time.now = IN_TWO_HOURS + NIGHT;
    expect(await t.agrees()).toBe(0);
    expect(t.logs).toEqual([]);
  });

  it("la nuit qui commence entre deux lectures de la base se voit sans en attendre une autre", async () => {
    const t = await ocean(nightly);
    t.time.now = IN_TWO_HOURS - 10_000;
    expect(await t.shield()).toBe(0);
    t.time.now = IN_TWO_HOURS + 10_000;
    expect(await t.agrees()).toBe(IN_TWO_HOURS + NIGHT);
    expect(t.db.argsOf("lire_foule_du_monde")).toHaveLength(1);
  });

  it("sans nuit réglée, rien ne se voit et l'attaque part", async () => {
    const t = await ocean();
    t.time.now = IN_TWO_HOURS + HOUR;
    expect(await t.agrees()).toBe(0);
  });

  it("une nuit que le joueur rompt en attaquant ne se voit plus", async () => {
    const t = await ocean((state) => ({ ...nightly(state), firstRaidDone: true }));
    const prey = oceanRivals(t.bob0)[0]?.id ?? "";
    t.time.now = IN_TWO_HOURS + HOUR;
    expect(await t.shield()).toBeGreaterThan(t.time.now);
    expect(await t.raid(BOB, prey, 1)).toMatchObject({ ok: true });
    t.time.now += 61_000;
    expect(await t.agrees()).toBe(0);
  });

  it("le bouclier reçu après une attaque perdue en son absence se voit", async () => {
    const t = await ocean();
    expect(await t.raid(ALICE, t.target, 50)).toMatchObject({ ok: true });
    const fight = t.war.attacks()[0]?.record.resolveAt ?? 0;
    t.time.now = fight + 1000;
    expect((await handleState(t.deps, ALICE)).status).toBe("done");
    const end = fight + BALANCE.rivals.incoming.shieldHours * HOUR;
    const home = firstSortie(await stateOf(t.repo, ALICE), "raid")?.returnsAt ?? 0;
    expect(home).toBeLessThan(end);
    t.time.now = Math.max(home, t.time.now + 61_000);
    expect(await t.agrees()).toBe(end);
    t.time.now = end;
    expect(await t.shield()).toBe(0);
  });
});

describe("rien de la nuit ne sort du serveur", () => {
  it("ni la réponse ni le journal ne disent l'heure, le réglage ou la raison", async () => {
    const t = setup();
    const foe = {
      slot: 41,
      name: "Bobus maximus",
      hue: 200,
      tier: 9,
      zone: 0,
      week: 0,
      contest: 0,
    };
    const scores = { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 };
    const start = t.time.now - HOUR;
    const secret = { shieldUntil: 0, nightStart: minuteOf(start), nightOffUntil: 12_345 };
    t.db.answer("lire_foule_du_monde", () => ({
      cards: [{ ...foe, scores, seenAt: start - HOUR, shield: 0, garde: secret }],
      taken: {},
      gardes: { 41: secret },
    }));
    const reply = await t.post("etat", { info: INFO });
    const { crowd } = (reply.body as { state: { crowd: Crowd } }).state;
    expect(crowd.cards[0]?.shield).toBe(start + NIGHT);
    expect(JSON.stringify(crowd)).not.toMatch(/nightStart|nightOff|garde|shieldUntil|12345/);
    expect(reply.body).not.toHaveProperty("gardes");
    await t.settle();
    expect(t.logs).toEqual([]);
    for (const { name, args } of t.db.calls)
      if (name !== "enregistrer") expect(JSON.stringify(args ?? null)).not.toMatch(/nightStart/);
  });
});
