import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { Order, OrganelleId, QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  drawQuests,
  serializeState,
} from "./index";
import type { PlayerState, Quest } from "./index";
import { organelleOpen } from "./open-organelles";
import { feasible } from "./quest-feasible";
import { maxLevelOf } from "./stats";

const START = 1_800_000_000_000;
const NOW = START + 10 * DAY_MS;
const DAY = 11;
const SAME = ["build", "upgradeStore"] as const satisfies readonly QuestId[];

function player(seed = 7, change: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(seed, START, NOW, { worldSeed: 27, slot: 4 });
  const ready: PlayerState = {
    ...base,
    tier: 9,
    organelles: {
      ...base.organelles,
      symbiosome: 1,
      mitochondrion: 3,
      vacuole: 5,
      nucleus: 6,
      ribosome: 3,
    },
    resources: { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e5 * MICRO },
    nextRaidAt: NOW + 30 * DAY_MS,
    ...change,
  };
  return advance(ready, NOW).state;
}

const item = (id: QuestId, more: Partial<Quest> = {}): Quest => ({
  ...{ id, target: 1, progress: 0, challenge: false, claimed: false },
  ...more,
});

const asked = (state: PlayerState): PlayerState => ({
  ...state,
  quests: { day: DAY, items: [item("upgradeStore")] },
});

const progress = (state: PlayerState): number | undefined => state.quests?.items[0]?.progress;

function started(state: PlayerState, order: Order): PlayerState {
  const step = applyOrder(state, order, NOW);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

function finished(state: PlayerState): PlayerState {
  return advance(state, state.construction?.endsAt ?? 0).state;
}

function tasksOf(state: PlayerState, day: number): readonly QuestId[] {
  return drawQuests(state, day)
    .items.filter(({ challenge }) => !challenge)
    .map(({ id }) => id);
}

function fullyGrown(state: PlayerState): Record<OrganelleId, number> {
  const organelles = { ...state.organelles };
  for (const id of ORGANELLE_IDS)
    if (organelleOpen(state, id)) organelles[id] = BALANCE.higherRanks.maxLevel;
  return organelles;
}

describe("la quête d'un organite, au choix (ADR 0264)", () => {
  it.each(["mitochondrion", "ribosome", "symbiosome", "vacuole"] as const)(
    "%s amélioré la finit, à la fin du chantier",
    (organelle) => {
      const working = started(asked(player()), { type: "upgrade", organelle });
      expect(progress(working)).toBe(0);
      expect(progress(finished(working))).toBe(1);
    },
  );

  it("un organite bâti, au premier niveau, la finit aussi", () => {
    const working = started(asked(player()), { type: "build", organelle: "plasmid" });
    expect(working.construction).toMatchObject({ organelle: "plasmid", toLevel: 1 });
    expect(progress(finished(working))).toBe(1);
  });

  it("déjà en cours dans une partie sauvegardée, chantier lancé compris, elle en profite", () => {
    const working = started(asked(player()), { type: "upgrade", organelle: "mitochondrion" });
    const saved = serializeState(working);
    expect(saved).toContain(
      '{"id":"upgradeStore","target":1,"progress":0,"challenge":false,"claimed":false}',
    );
    expect(progress(finished(deserializeState(saved)))).toBe(1);
  });

  it("la Réserve au maximum, elle reste faisable ; tous les organites au maximum, non", () => {
    const state = player();
    const top = maxLevelOf(state, "vacuole");
    const stocked = { ...state, organelles: { ...state.organelles, vacuole: top } };
    expect(feasible(stocked, "upgradeStore")).toBe(true);
    const full = fullyGrown(state);
    for (const id of SAME) {
      expect(feasible({ ...state, organelles: full }, id), id).toBe(false);
      expect(feasible({ ...state, organelles: { ...full, cilia: 19 } }, id), id).toBe(true);
    }
  });
});

describe("jamais le même jour que « Chantiers à terminer » (ADR 0264)", () => {
  it("sur 400 graines et 27 jours de suite, chacune sort, jamais les deux", () => {
    const seen = { build: 0, upgradeStore: 0 };
    const base = player();
    for (let seed = 1; seed <= 400; seed += 1) {
      let state: PlayerState = { ...base, seed, tier: seed % 2 === 0 ? 4 : 9, quests: null };
      for (let day = 1; day <= 27; day += 1) {
        const quests = drawQuests(state, day);
        const ids = quests.items.map(({ id }) => id);
        const both = SAME.filter((id) => ids.includes(id));
        expect(both.length, `graine ${String(seed)}, jour ${String(day)}`).toBeLessThan(2);
        expect(ids).toHaveLength(BALANCE.quests.perDay + 1);
        for (const id of both) seen[id] += 1;
        state = { ...state, quests };
      }
    }
    expect(seen.build).toBeGreaterThan(1000);
    expect(seen.upgradeStore).toBeGreaterThan(1000);
  });

  it("plus assez de quêtes neuves : une quête de la veille revient, jamais la jumelle", () => {
    const pool = BALANCE.quests.pool;
    const others = (Object.keys(pool) as QuestId[]).filter(
      (id) => !pool[id].challenge && id !== "build" && id !== "upgradeStore",
    );
    const base = player();
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const twin of [[], ["build"], ["upgradeStore"]] as const) {
        const items = [...others, ...twin].map((id) => item(id));
        const state = { ...base, seed, quests: { day: DAY, items } };
        const ids = tasksOf(state, DAY + 1);
        expect(ids).toHaveLength(BALANCE.quests.perDay);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter((id) => id === "build" || id === "upgradeStore")).toHaveLength(1);
        expect(tasksOf(state, DAY + 1)).toEqual(ids);
      }
    }
  });

  it("une partie qui a déjà tiré les deux les garde, et un chantier avance les deux", () => {
    const state = player();
    const items = [item("build", { target: 2 }), item("upgradeStore")];
    const both = { ...state, quests: { day: DAY, items } };
    const kept = deserializeState(serializeState(both));
    expect(kept.quests?.items.map(({ id }) => id)).toEqual(["build", "upgradeStore"]);
    const done = finished(started(kept, { type: "upgrade", organelle: "mitochondrion" }));
    expect(done.quests?.items.map((quest) => quest.progress)).toEqual([1, 1]);
  });
});
