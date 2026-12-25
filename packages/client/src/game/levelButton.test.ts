import { MICRO, createPlayer, levelCost, levelDuration, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { hasLevelLegend, levelView } from "./levelButton";
import type { LevelOffer } from "./levelButton";

const NOW = 1_800_000_000_000;
const RICH = 1_000_000 * MICRO;
const FREE = { sugar: 0, bricks: 0, proteins: 0 };
const QUEUE_TIER = BALANCE.buildQueue.tier;

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 9, mitochondrion: 4, ribosome: 4, vacuole: 4 },
    resources: { sugar: RICH, bricks: RICH, proteins: RICH },
    ...more,
  };
}

const levels = (state: PlayerState, more: Partial<Record<OrganelleId, number>>): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, ...more },
});

const site = (organelle: OrganelleId, toLevel: number, left = 59_000) => ({
  construction: { organelle, toLevel, endsAt: NOW + left, helped: false },
});

const fullQueue = {
  buildQueue: Array.from({ length: BALANCE.buildQueue.size }, () => ({
    organelle: "cilia" as const,
    toLevel: 1,
    paid: FREE,
  })),
};

function offer(state: PlayerState, id: OrganelleId): LevelOffer {
  const { step } = levelView(state, id);
  if (step?.kind !== "offer") throw new Error(`pas d'offre : ${String(step?.kind)}`);
  return step;
}

describe("le bouton de niveau quand rien ne l'empêche", () => {
  it("bâtit au niveau zéro, améliore ensuite, au prix et au temps du moteur", () => {
    const state = player();
    expect(offer(state, "cilia")).toMatchObject({
      order: { type: "build", organelle: "cilia" },
      verb: "action.build",
      toLevel: 1,
      blocked: false,
    });
    const up = offer(state, "mitochondrion");
    expect(up).toMatchObject({
      order: { type: "upgrade", organelle: "mitochondrion" },
      verb: "action.upgrade",
      toLevel: 5,
      blocked: false,
      lacks: [],
      waitMs: null,
    });
    expect(up.cost).toEqual(levelCost(state, "mitochondrion", 5));
    expect(up.durationMs).toBe(levelDuration(state, "mitochondrion", 5));
  });

  it("n'existe pas avant le palier qui débloque l'amélioration (F-03)", () => {
    const view = levelView(player({ tier: 1 }), "mitochondrion");
    expect(view.step).toBeNull();
    expect(view.shown).toBe(false);
  });
});

describe("le bouton de niveau trop cher", () => {
  it("s'éteint et dit ce qui manque, avec la plus longue attente", () => {
    const state = player({ resources: { sugar: 0, bricks: 0, proteins: 0 } });
    const up = offer(state, "mitochondrion");
    expect(up.blocked).toBe(true);
    expect(up.lacks.map((lack) => lack.resource)).toContain("bricks");
    expect(up.waitMs).toBe(Math.max(...up.lacks.map((lack) => lack.waitMs ?? 0)));
  });
});

describe("le bouton de niveau pendant un chantier", () => {
  it("ailleurs, la file ouverte : il met en file", () => {
    const up = offer(player(site("ribosome", 5)), "mitochondrion");
    expect(up).toMatchObject({ verb: "action.queue", icon: "queue", blocked: false });
  });

  it("de son propre organite : la jauge du chantier, et le niveau d'après à mettre en file", () => {
    const view = levelView(player(site("ribosome", 5)), "ribosome");
    expect(view.running).toMatchObject({ toLevel: 5, endsAt: NOW + 59_000 });
    expect(view.step).toMatchObject({ kind: "offer", verb: "action.queue", toLevel: 6 });
  });

  it("avant la file : éteint, et l'instant où le suivant pourra partir ; jamais « dans 0 s »", () => {
    const early = levels(player({ tier: QUEUE_TIER - 1 }), { ribosome: 0 });
    const view = levelView({ ...early, ...site("mitochondrion", 5) }, "ribosome");
    expect(view.step).toMatchObject({ kind: "offer", verb: "action.build", blocked: true });
    expect(view.nextIn).toBe(59_000);
    expect(view.queueFull).toBe(false);
    for (const left of [0, -5])
      expect(
        levelView({ ...early, ...site("mitochondrion", 5, left) }, "ribosome").nextIn,
      ).toBeNull();
  });

  it("la file pleine : éteint, et c'est la file pleine qui parle", () => {
    const state = player({ ...site("ribosome", 5), ...fullQueue });
    const view = levelView(state, "mitochondrion");
    expect(view.step).toMatchObject({ kind: "offer", blocked: true });
    expect(view.queueFull).toBe(true);
    expect(view.nextIn).toBeNull();
  });

  it("la file pleine et son propre chantier : la jauge seule, pas un second bouton éteint", () => {
    const view = levelView(player({ ...site("ribosome", 5), ...fullQueue }), "ribosome");
    expect(view.running?.toLevel).toBe(5);
    expect(view.step).toBeNull();
    expect(view.queueFull).toBe(true);
  });

  it("vers le plus haut niveau, la file pleine : rien à ajouter après", () => {
    const top = maxLevelOf(player(), "ribosome");
    const last = levels(player(), { ribosome: top - 1 });
    const view = levelView({ ...last, ...site("ribosome", top), ...fullQueue }, "ribosome");
    expect(view.queueFull).toBe(false);
    expect(view.step).toBeNull();
  });
});

describe("le bouton de niveau qui montre le chemin", () => {
  it("le Noyau trop bas : le niveau de Noyau à atteindre", () => {
    const state = levels(player(), { nucleus: 4 });
    expect(levelView(state, "mitochondrion").step).toEqual({ kind: "nucleus", level: 5 });
  });

  it("la Vacuole garde son avance sur le Noyau", () => {
    const ahead = BALANCE.nucleusRule.storageAhead;
    const state = levels(player(), { nucleus: 4, vacuole: 4 + ahead });
    expect(levelView(state, "vacuole").step).toEqual({ kind: "nucleus", level: 5 });
    expect(offer(levels(state, { vacuole: 4 }), "vacuole").blocked).toBe(false);
  });

  it("des organites que le Noyau demande : éteint, chacun nommé", () => {
    const low = offer(levels(player(), { nucleus: 6, mitochondrion: 6, ribosome: 1 }), "nucleus");
    expect(low.blocked).toBe(true);
    expect(low.missing.map((need) => need.organelle)).toContain("ribosome");
    expect(low.lacks).toEqual([]);
  });

  it("au plus haut niveau : « Niveau maximum », ou la terre ferme pour aller au-delà", () => {
    const top = BALANCE.higherRanks.maxLevel;
    const state = levels(player({ tier: BALANCE.apex.tier }), { nucleus: top, ribosome: top });
    expect(levelView(state, "ribosome").step).toEqual({ kind: "land", level: top + 1 });
    const early = levels(player({ tier: BALANCE.apex.tier - 1 }), { nucleus: top, ribosome: top });
    expect(levelView(early, "ribosome").step).toEqual({ kind: "top" });
  });

  it("un APEX au rang 20 : le niveau 21 est proposé, sans « aller plus loin »", () => {
    const top = BALANCE.higherRanks.maxLevel;
    const land = levels(player({ apex: { endsAt: NOW - 1, place: 3 } }), {
      nucleus: top + 1,
      ribosome: top,
    });
    expect(offer(land, "ribosome")).toMatchObject({ toLevel: top + 1, land: true, further: false });
  });
});

describe("la légende du « ? »", () => {
  it("se montre dès qu'il y a une icône à nommer, jamais avant", () => {
    const asked = (state: PlayerState, id: OrganelleId): boolean =>
      hasLevelLegend(state, id, levelView(state, id));
    expect(asked(player({ tier: 1 }), "mitochondrion")).toBe(false);
    expect(asked(player(), "mitochondrion")).toBe(true);
    expect(asked(player(), "cilia")).toBe(true);
    expect(asked(player({ tier: 1, ...site("mitochondrion", 5) }), "mitochondrion")).toBe(true);
  });
});
