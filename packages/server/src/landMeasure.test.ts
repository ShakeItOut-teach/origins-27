// La mesure de la terre ferme (règle C-17, ADR 0115) : ce que font les APEX, sans les nommer.
// Deux mesures, notées après la réponse par `noter_terre` : les rangs de terre lancés (par organite,
// et le nombre d'APEX qui en lancent un), et ce que rapportent les événements de terre.
import {
  DAY_MS,
  ZONE_COUNT,
  createPlayer,
  eventDeposits,
  oceanEvents,
  serializeState,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, ZONE_EVENT_KINDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gatherMeasure, rankMeasure } from "./landMeasure";
import { ORDER_ID, START, setup } from "./router-setup";

const SEA_TOP = BALANCE.higherRanks.maxLevel;
const LAND_TOP = SEA_TOP + BALANCE.apex.landRanks.levels;
const LANDED = { endsAt: START + 20 * DAY_MS, place: 4 };
const HOUR = 3_600_000;

/** Un joueur du palier de l'APEX, tout au rang 20, très riche : sur la terre ferme ou non. */
function racer(now: number, land: boolean, levels: Partial<Record<OrganelleId, number>> = {}) {
  const base = createPlayer(42, START, now, { worldSeed: 27, slot: 0 });
  const top = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, SEA_TOP])) as Record<
    OrganelleId,
    number
  >;
  const state: PlayerState = {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    energy: 50,
    organelles: { ...top, ...levels },
    resources: { sugar: 10 ** 15, bricks: 10 ** 15, proteins: 10 ** 12 },
    apex: land ? LANDED : null,
  };
  return JSON.parse(serializeState(state)) as unknown;
}

/** Une éruption en cours dans la seconde moitié de la saison, et un de ses gisements. */
function eruption(): { at: number; deposit: string } {
  for (let at = START + 20 * DAY_MS; at < START + 26 * DAY_MS; at += HOUR) {
    const event = oceanEvents(27, at).find((entry) => entry.kind === "eruption");
    const deposit = event === undefined ? undefined : eventDeposits(event)[0];
    if (event !== undefined && deposit !== undefined) {
      return { at: event.startsAt + HOUR, deposit: deposit.id };
    }
  }
  throw new Error("éruption attendue");
}

const upgrade = (organelle: OrganelleId) => ({
  orderId: ORDER_ID,
  order: { type: "upgrade", organelle },
});

describe("la mesure des rangs 21 lancés par les APEX", () => {
  it("le premier rang 21 d'un APEX compte l'organite, et l'APEX une seule fois", async () => {
    const t = setup();
    t.time.now = START + 25 * DAY_MS;
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: racer(t.time.now, true),
      version: 1,
    });
    const reply = await t.post("ordre", upgrade("nucleus"));
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toEqual([
      { p_saison: 1, p_mesure: "landRank:nucleus", p_quantite: 0 },
      { p_saison: 1, p_mesure: "landRank", p_quantite: 0 },
    ]);
  });

  it("un rang 21 de plus compte son organite, pas un APEX de plus", async () => {
    const t = setup();
    t.time.now = START + 25 * DAY_MS;
    const ready = racer(t.time.now, true, { nucleus: LAND_TOP });
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: ready, version: 1 });
    const reply = await t.post("ordre", upgrade("receptor"));
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toEqual([
      { p_saison: 1, p_mesure: "landRank:receptor", p_quantite: 0 },
    ]);
  });

  it("un refus, un ordre rejoué ou un rang sous la mer ne comptent pas", async () => {
    const t = setup();
    t.time.now = START + 25 * DAY_MS;
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: racer(t.time.now, true),
      version: 1,
    });
    // Le Noyau commande : sans lui au rang 21, les Récepteurs sont refusés.
    const refused = await t.post("ordre", upgrade("receptor"));
    expect(refused.body).toMatchObject({ status: "done", outcome: { ok: false } });
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toEqual([]);
    const u = setup();
    u.time.now = START + 25 * DAY_MS;
    u.states.set("10000000-0000-4000-8000-000000000001", {
      etat: racer(u.time.now, false, { nucleus: 19 }),
      version: 1,
    });
    const sea = await u.post("ordre", upgrade("nucleus"));
    expect(sea.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await u.settle();
    expect(u.db.argsOf("noter_terre")).toEqual([]);
  });
});

describe("la mesure de ce que rapportent les événements de terre", () => {
  it("une récolte d'APEX dans une éruption : une récolte de plus, et son butin en millionièmes", async () => {
    const { at, deposit } = eruption();
    const t = setup();
    t.time.now = at;
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: racer(at, true), version: 1 });
    const body = { orderId: ORDER_ID, order: { type: "gather", deposit } };
    const reply = await t.post("ordre", body);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    const { state } = reply.body as { state: { sorties: [{ loot: number }] } };
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toEqual([
      { p_saison: 1, p_mesure: "gather:eruption", p_quantite: state.sorties[0].loot },
    ]);
    // Rejouée, la récolte n'est pas comptée deux fois.
    await t.post("ordre", body);
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toHaveLength(1);
  });

  it("la même récolte, sous la mer : rien n'est noté pour la terre ferme", async () => {
    const { at, deposit } = eruption();
    const t = setup();
    t.time.now = at;
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: racer(at, false), version: 1 });
    const reply = await t.post("ordre", { orderId: ORDER_ID, order: { type: "gather", deposit } });
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_terre")).toEqual([]);
  });
});

describe("les noms des mesures", () => {
  it("chaque nom possible passe le contrôle de la base (`noter_terre`)", () => {
    // La même forme que la contrainte de `mesures_terre` (migration 20261216000001).
    const shape = /^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$/;
    const names = [
      "landRank",
      ...ORGANELLE_IDS.map(rankMeasure),
      ...ZONE_EVENT_KINDS.flatMap((kind) => [
        gatherMeasure({ kind, born: true }),
        gatherMeasure({ kind, born: false }),
      ]),
    ];
    for (const name of names) expect(name, name).toMatch(shape);
  });
});
