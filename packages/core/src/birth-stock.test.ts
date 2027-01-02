import { FIRST_TROOP_COUNT, ORGANELLE_IDS } from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  SAVE_VERSION,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  serializeState,
  stampPresence,
  summarizeAbsence,
  visiblePlaces,
} from "./index";
import type { PlayerState } from "./index";
import { placeOffer } from "./world";

const START = 1_800_000_000_000;
const HOUR = 3_600_000;
const SEEDS = [1, 7, 42, 99, 500];

const born = (seed = 7): PlayerState =>
  createPlayer(seed, START, START, { worldSeed: 5, slot: seed % 400 });

function ok(state: PlayerState, order: Order): PlayerState {
  const result = applyOrder(state, order, state.now);
  if (!result.ok) throw new Error(`${JSON.stringify(order)} : ${result.error}`);
  return result.state;
}

const build = (organelle: OrganelleId): Order => ({ type: "build", organelle });

const accepted = (state: PlayerState): readonly OrganelleId[] =>
  ORGANELLE_IDS.filter((id) =>
    (["build", "upgrade"] as const).some(
      (type) => applyOrder(state, { type, organelle: id }, state.now).ok,
    ),
  );

describe("naître avec de quoi commencer, sans toucher la cellule (ADR 0284)", () => {
  it("la Mitochondrie se paie dès la naissance, et c'est le seul achat possible", () => {
    for (const seed of SEEDS) expect(accepted(born(seed))).toEqual(["mitochondrion"]);
  });

  it("la Mitochondrie lancée puis annulée rend tout : on peut la relancer", () => {
    const started = ok(born(), build("mitochondrion"));
    const undone = ok(started, { type: "undoStart", target: "construction" });
    expect(undone.resources).toEqual(born().resources);
    expect(accepted(undone)).toEqual(["mitochondrion"]);
  });

  it("qui refuse le guide attend, mais l'ATP vient tout seul jusqu'au deuxième bâtiment", () => {
    const started = ok(born(), build("mitochondrion"));
    const done = advance(started, START + 20_000).state;
    expect(accepted(done)).not.toContain("ribosome");
    const second = ok(advance(done, START + HOUR).state, build("ribosome"));
    expect(advance(second, second.now + HOUR).state.tier).toBe(1);
  });

  it("tout dépensé, l'ATP revient sans rien faire, même quand les cellules filles en mangent", () => {
    const started = advance(ok(born(), build("mitochondrion")), START + HOUR).state;
    const empty = { sugar: 0, bricks: 0, proteins: 0 };
    const poor: PlayerState = {
      ...started,
      tier: 3,
      resources: empty,
      troops: { ...started.troops, hunter: FIRST_TROOP_COUNT },
      organelles: { ...started.organelles, nursery: 1, ribosome: 1 },
    };
    expect(advance(poor, poor.now + HOUR).state.resources.sugar).toBeGreaterThan(0);
  });

  it("sans un seul ATP, la carte s'ouvre encore : une récolte ne coûte que de l'énergie", () => {
    const poor: PlayerState = {
      ...born(),
      tier: 3,
      resources: { sugar: 0, bricks: 0, proteins: 0 },
      troops: { ...born().troops, hunter: 200 },
    };
    expect(advance(poor, poor.now + HOUR).state.resources.sugar).toBe(0);
    const [place] = visiblePlaces(poor.worldSeed, poor.slot).filter(
      (one) => placeOffer(one).resource === "sugar",
    );
    if (place === undefined) throw new Error("gisement attendu");
    const sent = ok(poor, { type: "sendExpedition", place: place.id });
    const back = advance(sent, sent.now + placeOffer(place).durationMs).state;
    expect(back.resources.sugar).toBeGreaterThan(0);
  });
});

describe("les parties gardées d'avant", () => {
  const saved = (state: PlayerState, version: number): string =>
    JSON.stringify({ ...(JSON.parse(serializeState(state)) as object), version });
  const poorNewborn = { ...born(), resources: { sugar: 0, bricks: 0, proteins: 0 } };

  it("née sans rien et rien bâti : elle reçoit la réserve de naissance, une seule fois", () => {
    const read = deserializeState(saved(poorNewborn, 54));
    expect(read.resources).toEqual(born().resources);
    expect(accepted(read)).toEqual(["mitochondrion"]);
    expect(deserializeState(saved(poorNewborn, SAVE_VERSION)).resources.sugar).toBe(0);
  });

  it("déjà plus riche, ou déjà bâtie : rien ne change", () => {
    const rich = { ...born(), resources: { sugar: 90 * MICRO, bricks: 40 * MICRO, proteins: 0 } };
    expect(deserializeState(saved(rich, 54)).resources).toEqual(rich.resources);
    const built = advance(ok(born(), build("mitochondrion")), START + 20_000).state;
    const spent = { ...built, resources: poorNewborn.resources };
    expect(deserializeState(saved(spent, 54)).resources).toEqual(spent.resources);
    const uncounted = { ...spent, counters: poorNewborn.counters };
    expect(deserializeState(saved(uncounted, 54)).resources).toEqual(spent.resources);
  });

  it("le bilan du retour ne raconte pas la réserve de naissance comme un gain", () => {
    const { heroes } = born();
    const opened = { ...heroes, chests: 0, arrival: 0, opened: heroes.arrival };
    const seen = stampPresence({ ...poorNewborn, heroes: opened }, START);
    const read = deserializeState(saved(seen, 54));
    expect(read.resources).toEqual(born().resources);
    const back = advance(read, START + HOUR).state;
    expect(summarizeAbsence(back, read).gained).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
  });
});

describe("une partie jouée se reconnaît encore", () => {
  it("le premier bâtiment la marque, une fois", () => {
    expect(born().counters.harvests).toBe(0);
    const started = ok(born(), build("mitochondrion"));
    expect(started.counters.harvests).toBe(1);
    const played = { ...born(), counters: { ...born().counters, harvests: 40 } };
    expect(ok(played, build("mitochondrion")).counters.harvests).toBe(40);
  });
});
