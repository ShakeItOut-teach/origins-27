// La place à l'arrivée sur la terre ferme passe par le serveur (BP-04) : la base écrit chaque
// sortie des eaux avec la partie qui la lance (règle B-06), la foule du monde les rend, et deux
// humains partis le même matin n'ont jamais la même place.
import { MICRO, deserializeState } from "@o27/core";
import type { ApexLanding, PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, setup } from "./router-setup";

const TRIP = BALANCE.apex.hours * 3_600_000;
const MINUTE = 60_000;

type Game = ReturnType<typeof setup>;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function stateOf(t: Game, playerId: string): PlayerState {
  const saved = t.states.get(playerId);
  if (saved === undefined) throw new Error("partie attendue");
  return deserializeState(JSON.stringify(saved.etat));
}

/** Une partie au palier de l'APEX, tout au niveau 20, riche, posée en base. */
async function ready(t: Game, token: string, playerId: string): Promise<void> {
  await t.post("etat", { info: INFO }, token);
  const saved = t.states.get(playerId);
  if (saved === undefined) throw new Error("partie attendue");
  const state = stateOf(t, playerId);
  const organelles = { ...state.organelles };
  for (const organelle of ORGANELLE_IDS) organelles[organelle] = BALANCE.apex.allBuildingsLevel;
  const shaped: PlayerState = {
    ...state,
    tier: BALANCE.apex.tier,
    zone: 3,
    organelles,
    resources: { sugar: 10 ** 7 * MICRO, bricks: 10 ** 7 * MICRO, proteins: 10 ** 6 * MICRO },
  };
  t.states.set(playerId, { ...saved, etat: JSON.parse(JSON.stringify(shaped)) as unknown });
}

async function leave(t: Game, token: string, n: number): Promise<void> {
  const reply = await t.post("ordre", { orderId: id(n), order: { type: "leaveWater" } }, token);
  expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
}

/** Alice (place 0) et Bob (place 1), du même monde, sortis des eaux à la même milliseconde. */
async function sameMorning(): Promise<Game> {
  const t = setup();
  await ready(t, "JETON", "joueur-1");
  await ready(t, "COMPTE", "compte-3");
  await leave(t, "JETON", 1);
  await leave(t, "COMPTE", 2);
  return t;
}

describe("la place à l'arrivée compte les humains arrivés avant soi, au serveur (BP-04)", () => {
  it("la sortie lancée est écrite avec la partie, et la foule du monde la rend", async () => {
    const t = await sameMorning();
    const endsAt = stateOf(t, "joueur-1").apex?.endsAt;
    expect(endsAt).toBe(t.time.now + TRIP);
    expect(t.landings(1)).toEqual([
      { slot: 0, at: endsAt },
      { slot: 1, at: endsAt },
    ]);
  });

  it("partis le même matin, au même instant : deux places, la plus petite place de l'océan d'abord", async () => {
    const t = await sameMorning();
    t.time.now += TRIP + 2 * MINUTE;
    // Bob revient le premier : il ne prend pas la place d'Alice pour autant.
    await t.post("etat", { info: INFO }, "COMPTE");
    await t.post("etat", { info: INFO }, "JETON");
    const alice = stateOf(t, "joueur-1").apex?.place ?? 0;
    const bob = stateOf(t, "compte-3").apex?.place ?? 0;
    expect(alice).toBeGreaterThan(0);
    expect(bob).toBe(alice + 1);
    // Le coffre suit la place.
    expect(stateOf(t, "compte-3").chests.find((chest) => chest.kind === "apex")?.level).toBe(bob);
  });

  it("le joueur ne reçoit que les sorties déjà arrivées, pas celles encore en route", async () => {
    const t = await sameMorning();
    t.time.now += 2 * MINUTE;
    const before = await t.post("etat", { info: INFO }, "COMPTE");
    expect(
      (before.body as { state: { crowd: { landings: ApexLanding[] } } }).state.crowd.landings,
    ).toEqual([]);
    t.time.now += TRIP;
    const after = await t.post("etat", { info: INFO }, "COMPTE");
    const endsAt = stateOf(t, "joueur-1").apex?.endsAt;
    expect(
      (after.body as { state: { crowd: { landings: ApexLanding[] } } }).state.crowd.landings,
    ).toEqual([
      { slot: 0, at: endsAt },
      { slot: 1, at: endsAt },
    ]);
  });

  it("une base qui ne rend pas les sorties : l'arrivée attend, puis se compte à son heure", async () => {
    const t = await sameMorning();
    const endsAt = stateOf(t, "joueur-1").apex?.endsAt ?? 0;
    const known = t.landings(1);
    t.db.answer("lire_foule_du_monde", () => ({ cards: [] }));
    t.time.now += TRIP + 2 * MINUTE;
    await t.post("etat", { info: INFO }, "COMPTE");
    expect(stateOf(t, "compte-3").apex).toEqual({ endsAt, place: 0 });
    t.db.answer("lire_foule_du_monde", () => ({ cards: [], landings: known }));
    t.time.now += 2 * MINUTE;
    await t.post("etat", { info: INFO }, "COMPTE");
    await t.post("etat", { info: INFO }, "JETON");
    const alice = stateOf(t, "joueur-1").apex?.place ?? 0;
    expect(alice).toBeGreaterThan(0);
    expect(stateOf(t, "compte-3").apex?.place).toBe(alice + 1);
  });
});
