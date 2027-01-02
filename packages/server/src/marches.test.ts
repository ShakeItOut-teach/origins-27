import { GESTURE_KEEP_DAYS, GESTURE_MAX, MARCH_GESTURES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { DAY_MS, createPlayer, partyOf, serializeState, visiblePrey } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { NOW, START as SEASON_START, setup as served } from "./router-setup";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;
const LEAD: HeroId = "heros-helicoprion";
const SECOND: HeroId = "heros-tiktaalik";
const GUARD: HeroId = "heros-limule";
const OWN = { level: 3, stars: 0, experience: 0 };
const PREYS = visiblePrey(27, 4).map((prey) => prey.id);
const ACCEPTED = { status: "done", outcome: { ok: true } };
const refused = (error: string) => ({ status: "done", outcome: { ok: false, error } });

async function setup(tier = 9) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => START + 60_000,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const first = await seen(deps);
  const saved = await repo.load(ALICE);
  if (saved === null) throw new Error("partie attendue");
  const state: PlayerState = {
    ...first,
    ...{ tier, slot: 4, energy: 20, troops: partyOf({ hunter: 60, armored: 40, carrier: 30 }) },
    heroes: {
      ...first.heroes,
      owned: { [LEAD]: OWN, [SECOND]: OWN, [GUARD]: OWN },
      ...{ offense: LEAD, defense: GUARD },
    },
  };
  await repo.commit({
    playerId: ALICE,
    expectedVersion: saved.version,
    state: JSON.stringify(state),
    order: null,
  });
  let n = 0;
  const send = (order: object, id = (n += 1)) =>
    handleOrder(deps, ALICE, {
      orderId: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
      order,
    });
  return { deps, send };
}

async function seen(deps: ServerDeps): Promise<PlayerState> {
  const answer = await handleState(deps, ALICE);
  if (answer.status !== "done") throw new Error("état attendu");
  return answer.state;
}

describe("la garde et les marches passent par le serveur (ADR 0280)", () => {
  const party = partyOf({ hunter: 20, carrier: 10 });
  const march = { type: "setMarch", march: 1, hero: SECOND, party };

  it("une marche réglée est enregistrée, relue ailleurs, et part avec son héros", async () => {
    const { deps, send } = await setup();
    expect(await send(march)).toMatchObject(ACCEPTED);
    const kept = (await seen(deps)).marches;
    expect(kept).toMatchObject({ custom: true });
    expect(kept.plans[1]).toEqual({ hero: SECOND, party });
    const hunt = { type: "sendHunt", prey: PREYS[0], party, march: 1 };
    expect(await send(hunt)).toMatchObject(ACCEPTED);
    const state = await seen(deps);
    expect(state.sorties[0]).toMatchObject({ march: 1, leader: SECOND });
    expect(state.heroes).toMatchObject({ offense: LEAD, defense: GUARD });
    expect(await send({ ...hunt, prey: PREYS[1] })).toMatchObject(refused("marchOut"));
  });

  it("les trois marches ne dépassent jamais l'armée, et changer un héros vide l'autre place", async () => {
    const { deps, send } = await setup();
    const more = { ...march, party: partyOf({ hunter: 21 }) };
    expect(await send(more)).toMatchObject(refused("noTroops"));
    expect(await send({ type: "setMarchMode", mode: "custom" })).toMatchObject(ACCEPTED);
    expect(await send(more)).toMatchObject(refused("noTroops"));
    expect(await send({ ...march, march: 2 })).toMatchObject(ACCEPTED);
    const plans = (await seen(deps)).marches.plans;
    expect(plans.map(({ hero }) => hero)).toEqual([null, null, SECOND]);
    expect(plans.map((plan) => plan.party.hunter)).toEqual([20, 20, 20]);
    expect(await send({ type: "setMarchMode", mode: "balanced" })).toMatchObject(ACCEPTED);
    expect((await seen(deps)).marches.custom).toBe(false);
  });

  it("une cellule placée ne part pas, même si le téléphone la demande", async () => {
    const { deps, send } = await setup();
    const place = { type: "placeGuards", party: partyOf({ hunter: 50, armored: 40 }) };
    expect(await send(place, 41)).toMatchObject(ACCEPTED);
    const after = await seen(deps);
    expect(await send(place, 41)).toMatchObject({ status: "done", replayed: true });
    expect(await send(place, 42)).toMatchObject(ACCEPTED);
    expect((await seen(deps)).guards).toEqual(after.guards);
    const hunt = { type: "sendHunt", prey: PREYS[0], party: partyOf({ hunter: 11 }) };
    expect(await send(hunt)).toMatchObject(refused("noTroops"));
    expect(await send({ ...hunt, march: 0 })).toMatchObject(refused("noTroops"));
    expect(await send({ ...hunt, party: partyOf({ hunter: 10 }) })).toMatchObject(ACCEPTED);
  });

  it("refusés proprement : trop de cellules, héros pas trouvé, palier fermé", async () => {
    const { send } = await setup();
    const many = { type: "placeGuards", party: partyOf({ hunter: 61 }) };
    expect(await send(many)).toMatchObject(refused("noTroops"));
    const stranger = { ...march, hero: "heros-mosasaure" };
    expect(await send(stranger)).toMatchObject(refused("noHero"));
    const young = await setup(0);
    for (const order of [many, march, { type: "setMarchMode", mode: "custom" }])
      expect(await young.send(order)).toMatchObject(refused("locked"));
  });

  it("le schéma borne tout : numéro de marche, façon, nombres et champs en trop", async () => {
    const { send } = await setup();
    for (const order of [
      { ...march, march: 3 },
      { ...march, march: -1 },
      { ...march, march: 0.5 },
      { ...march, hero: "heros-dragon" },
      { ...march, party: { ...party, hunter: 100_001 } },
      { ...march, lead: LEAD },
      { type: "setMarchMode", mode: "forte" },
      { type: "placeGuards", party: { ...party, hunter: -1 } },
      { type: "sendHunt", prey: PREYS[0], party, march: 3 },
    ])
      expect(await send(order), JSON.stringify(order)).toEqual({ status: "invalid" });
  });

  it("un départ avec une marche, une marche réglée et des cellules placées se comptent, chacun à part (C-17)", async () => {
    const player = "10000000-0000-4000-8000-000000000001";
    const born = createPlayer(7, SEASON_START, NOW, { worldSeed: 27, slot: 4 });
    const state: PlayerState = {
      ...born,
      ...{ tier: 9, energy: 20, troops: partyOf({ hunter: 60, armored: 40, carrier: 30 }) },
      nextRaidAt: NOW + 30 * DAY_MS,
      heroes: { ...born.heroes, owned: { [LEAD]: OWN, [SECOND]: OWN }, offense: LEAD },
    };
    const t = served();
    t.states.set(player, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
    const post = async (n: number, order: object) => {
      const orderId = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
      return (await t.post("ordre", { orderId, order })).body;
    };
    const hunt = (index: number, more: object = {}) => ({
      ...{ type: "sendHunt", prey: PREYS[index], party },
      ...more,
    });
    const place = { type: "placeGuards", party: partyOf({ armored: 5 }) };
    const many = { type: "placeGuards", party: partyOf({ hunter: 61 }) };
    expect(await post(1, march)).toMatchObject(ACCEPTED);
    expect(await post(1, march)).toMatchObject({ replayed: true });
    expect(await post(2, place)).toMatchObject(ACCEPTED);
    expect(await post(3, many)).toMatchObject(refused("noTroops"));
    expect(await post(4, hunt(0, { march: 1 }))).toMatchObject(ACCEPTED);
    expect(await post(4, hunt(0, { march: 1 }))).toMatchObject({ replayed: true });
    expect(await post(5, hunt(1, { march: 1 }))).toMatchObject(refused("marchOut"));
    expect(await post(6, hunt(1))).toMatchObject(ACCEPTED);
    await t.settle();
    const counted = (gestures: object) => ({
      ...{ p_jour: "2027-01-04", p_palier: 9, p_gestes: gestures },
      ...{ p_plafond: GESTURE_MAX, p_garder_jours: GESTURE_KEEP_DAYS },
    });
    const { sent, set, guards } = MARCH_GESTURES;
    expect(t.db.argsOf("noter_gestes")).toEqual([
      counted({ [set]: 1 }),
      counted({ [guards]: 1 }),
      counted({ sortieOne: 1, [sent]: 1 }),
      counted({ sortieTwo: 1 }),
    ]);
  });
});
