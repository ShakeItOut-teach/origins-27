import {
  MICRO,
  applyOrder,
  closedRanks,
  createPlayer,
  crisisRate,
  maxTrainable,
  partyOf,
  productionRate,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TRAIN_COUNT_MAX } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { birthLines } from "./centrosome";
import {
  ONE_BIRTH,
  birthCount,
  birthLimit,
  birthMax,
  centrosomeSheetLegend,
  growthOf,
  helpItems,
  hungerWith,
  sendAsked,
  touchClosed,
  turnFold,
} from "./centrosomeView";
import { sheetShownFor } from "./sheetLegend";
import { countGesturesOn, pendingGestures } from "./gestures";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

const T0 = 1_800_000_000_000;

function player(tier: number, sugar = 50_000): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    troopRank: 1,
    organelles: { ...base.organelles, mitochondrion: 4, nursery: 2, nucleus: 3 },
    resources: { sugar: sugar * MICRO, bricks: 50_000 * MICRO, proteins: 50_000 * MICRO },
    troops: partyOf({ hunter: 10 }),
  };
}

describe("le nombre demandé, envoyé en un ordre", () => {
  it("« Max » vaut ce que le moteur permet, zéro quand rien n'est payable", () => {
    const state = player(4);
    expect(birthMax(state, "hunter")).toBe(maxTrainable(state, "hunter"));
    expect(birthMax(player(4, 0), "hunter")).toBe(0);
  });

  it("de quoi en payer une seule : Max vaut 1", () => {
    const price = BALANCE.troops.hunter.cost.sugar;
    const state = player(4, price);
    expect(maxTrainable(state, "hunter")).toBe(0);
    expect(birthMax(state, "hunter")).toBe(1);
    expect(birthMax(player(4, price - 1), "hunter")).toBe(0);
  });

  it("« Max » ni le champ ne dépassent jamais la borne d'un ordre", () => {
    expect(birthLimit(player(4, 1e9), "hunter")).toBeLessThanOrEqual(TRAIN_COUNT_MAX);
    expect(birthMax(player(4, 1e9), "hunter")).toBeLessThanOrEqual(TRAIN_COUNT_MAX);
  });

  it("un seul ordre, et le geste dit d'où vient le nombre ; une seule n'a pas de geste à elle", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = player(4);
    sendAsked(state, "hunter", ONE_BIRTH, (order) => sent.push(order));
    expect(pendingGestures(shelf)).toEqual({});
    sendAsked(state, "hunter", { count: 37, by: "typed" }, (order) => sent.push(order));
    sendAsked(state, "hunter", { count: 12, by: "slid" }, (order) => sent.push(order));
    sendAsked(state, "hunter", { count: 52, by: "max" }, (order) => sent.push(order));
    expect(sent).toEqual(
      [1, 37, 12, 52].map((count) => ({ type: "trainTroop", troop: "hunter", count })),
    );
    expect(pendingGestures(shelf)).toMatchObject({ birthTyped: 1, birthSlid: 1, birthLotMax: 1 });
  });
});

const NOTHING = { picked: null, old: false, hunger: null };

describe("la faim en tête suit le nombre qu'on règle (ADR 0103)", () => {
  const perHour = (text: string | undefined): number => Number(text?.replace(/\D/g, "") ?? 0);

  it("au repos, ce que l'armée mange ; en réglant, avec celles qu'on demande", () => {
    const state = player(4);
    const rest = perHour(hungerWith(state, "hunter", ONE_BIRTH, "fr")?.text);
    const twenty = perHour(hungerWith(state, "hunter", { count: 20, by: "slid" }, "fr")?.text);
    expect(rest).toBeGreaterThan(0);
    expect(Math.abs(twenty - 3 * rest)).toBeLessThanOrEqual(3);
  });

  it("la production ne suivrait plus : il le dit, avant de lancer", () => {
    const state = { ...player(4), troops: partyOf({ hunter: 1 }) };
    expect(hungerWith(state, "hunter", ONE_BIRTH, "fr")?.short).toBe(false);
    expect(hungerWith(state, "hunter", { count: 1000, by: "max" }, "fr")?.short).toBe(true);
  });

  it("la file dépasse la production : le chiffre la compte, et l'alerte reste quand la case n'est plus payable", () => {
    const queued = (hunter: number, sugar: number): PlayerState => ({
      ...player(4, sugar),
      troops: partyOf({ hunter }),
      training: { troop: "hunter", remaining: 400, nextAt: T0 + 1000 },
      trainingQueue: [{ troop: "hunter", count: 100, paid: player(4).resources }],
    });
    const made = (state: PlayerState): number =>
      (crisisRate(state, productionRate(state, "sugar")) * 3_600_000) / MICRO;
    for (const [hunter, sugar] of [
      [10, 50_000],
      [10, 0],
      [0, 0],
    ] as const) {
      const state = queued(hunter, sugar);
      const hunger = hungerWith(state, "hunter", ONE_BIRTH, "fr");
      const born = { ...player(4), troops: partyOf({ hunter: hunter + 500 }) };
      expect(hunger?.text).toBe(hungerWith(born, "hunter", ONE_BIRTH, "fr")?.text);
      expect(perHour(hunger?.text)).toBeGreaterThan(made(state));
      expect(hunger?.short).toBe(true);
    }
  });

  it("le maximum baisse après le réglage : la faim suit le nombre du bouton", () => {
    const price = BALANCE.troops.hunter.cost.sugar;
    const lowered = player(4, 26 * price);
    const asked = { count: 30, by: "typed" } as const;
    expect(birthCount(lowered, "hunter", asked)).toBe(26);
    expect(hungerWith(lowered, "hunter", asked, "fr")).toEqual(
      hungerWith(lowered, "hunter", { ...asked, count: 26 }, "fr"),
    );
    expect(hungerWith(lowered, "hunter", asked, "fr")).not.toEqual(
      hungerWith(lowered, "hunter", ONE_BIRTH, "fr"),
    );
  });

  it("aucune cellule fille : rien, puis ce que mangeront les premières", () => {
    const none = { ...player(4), troops: partyOf({}) };
    expect(hungerWith(none, "hunter", ONE_BIRTH, "fr")).toBeNull();
    expect(
      perHour(hungerWith(none, "hunter", { count: 5, by: "slid" }, "fr")?.text),
    ).toBeGreaterThan(0);
  });

  it("très grand, il s'abrège ; l'aide nomme alors la famine", () => {
    const vast = { ...player(4), troops: partyOf({ hunter: 90_000 }) };
    const hunger = hungerWith(vast, null, ONE_BIRTH, "fr");
    expect(hunger?.text).toMatch(/^−[\d,]+[kM]\u00A0\/\u00A0h$/);
    expect(helpItems(vast, { ...NOTHING, hunger })).toContain("short");
    expect(helpItems(vast, { ...NOTHING, hunger })).not.toContain("upkeep");
  });
});

describe("une cellule fille fermée touchée (ADR 0131, C-17)", () => {
  it("le toucher est compté (`lockedTroops`)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    touchClosed();
    expect(pendingGestures(shelf)).toEqual({ lockedTroops: 1 });
  });
});

describe("les anciennes, montrées d'un toucher (C-17)", () => {
  it("les montrer compte `oldTroops` ; les ranger ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const said: boolean[] = [];
    turnFold(false, "oldTroops", (open) => said.push(open));
    turnFold(true, "oldTroops", (open) => said.push(open));
    expect(said).toEqual([true, false]);
    expect(pendingGestures(shelf)).toEqual({ oldTroops: 1 });
  });
});

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("au palier des cellules filles : ni défense, ni cadenas", () => {
    const items = helpItems(player(4), NOTHING);
    expect(items).toEqual(["nursery", "head", "upkeep", "attack", "birth", "cost", "pick"]);
  });

  it("les rivaux ouverts : la défense ; la recherche des niveaux ouverte : le cadenas", () => {
    expect(helpItems(player(5), NOTHING)).toContain("defense");
    expect(helpItems(player(5), NOTHING)).not.toContain("closed");
    const eight = player(8);
    expect(closedRanks(eight).length).toBeGreaterThan(0);
    expect(helpItems(eight, NOTHING)).toEqual([
      "nursery",
      "head",
      "upkeep",

      "attack",
      "defense",
      "birth",
      "cost",
      "pick",
      "closed",
    ]);
    expect(helpItems({ ...eight, troopRank: 5 }, NOTHING)).not.toContain("closed");
  });
});

describe("l'aide suit ce que l'écran montre", () => {
  it("la cellule choisie dit son rôle, si elle en a un ; les anciennes, si elles sont là", () => {
    expect(helpItems(player(8), { ...NOTHING, picked: "hunter" })).not.toContain("role");
    expect(helpItems(player(8), { ...NOTHING, picked: "carrier" })).toContain("role");
    expect(helpItems(player(8), { ...NOTHING, old: true })).toContain("old");
    expect(helpItems(player(8), NOTHING)).not.toContain("old");
  });

  it("la file se nomme quand un lot attend, jamais avant", () => {
    const births = (state: PlayerState, troop: "hunter" | "swift"): PlayerState => {
      const step = applyOrder(state, { type: "trainTroop", troop, count: 2 }, state.now);
      if (!step.ok) throw new Error(step.error);
      return step.state;
    };
    const ids = (state: PlayerState) =>
      centrosomeSheetLegend(state, null, "fr").map(({ id }) => id);
    const one = births(player(8), "hunter");
    expect(ids(player(8))).not.toContain("queue");
    expect(ids(one)).not.toContain("queue");
    const two = births(one, "swift");
    expect(ids(two)).toContain("queue");
    expect(new Set(ids(two)).size).toBe(ids(two).length);
  });

  it("le prix de la cellule choisie est nommé, même quand le Noyau commande", () => {
    const at = (tier: number, nucleus: number, picked: TroopId) => {
      const base = player(tier);
      const state = { ...base, organelles: { ...base.organelles, nursery: 9, nucleus } };
      return {
        capped: sheetShownFor(state, "nursery").capped,
        ids: centrosomeSheetLegend(state, picked, "fr").map(({ id }) => id),
      };
    };
    const held = at(8, 9, "toxic");
    expect(held.capped).toBe(true);
    for (const id of ["bricks", "proteins", "levelUp", "organelle-reticulum"])
      expect(held.ids.filter((one) => one === id)).toEqual([id]);
    const free = at(4, 20, "hunter");
    expect(free.ids).toContain("levelUp");
    expect(free.ids).not.toContain("organelle-reticulum");
    expect(free.ids).not.toContain("proteins");
    for (const { ids } of [held, free]) expect(new Set(ids).size).toBe(ids.length);
  });

  it("sans aucune cellule fille : rien sur un total qui n'est pas montré", () => {
    const none = { ...player(4), troops: partyOf({}) };
    expect(helpItems(none, NOTHING)).toEqual([
      "nursery",
      "upkeep",
      "attack",
      "birth",
      "cost",
      "pick",
    ]);
  });
});

describe("l'unique « ? » du Centrosome bâti nomme aussi sa partie organite (G-60)", () => {
  it("le niveau et le prix de montée ; ni l'ATP ni la durée, déjà nommés par l'armée", () => {
    const state = player(8);
    const shown = sheetShownFor(state, "nursery");
    const ids = centrosomeSheetLegend(state, null, "fr").map((entry) => entry.id);
    expect(shown).toEqual({ level: true, offer: true, capped: false });
    expect(ids).toEqual(expect.arrayContaining(["level"]));
    expect(ids).not.toContain("sugar");
    expect(ids).not.toContain("time");
  });

  it("ce que la fiche montre, décidé comme elle : sans organite bâti, pas de niveau", () => {
    const bare = player(8);
    const none = { ...bare, organelles: { ...bare.organelles, nursery: 0 } };
    expect(sheetShownFor(none, "nursery").level).toBe(false);
    expect(sheetShownFor(none, "nursery").capped).toBe(false);
  });
});

describe("ce qui va naître d'une sorte, dit dans le panneau", () => {
  const queued = (...lots: readonly (readonly [TroopId, number])[]): PlayerState =>
    lots.reduce((state, [troop, count]) => {
      const step = applyOrder(state, { type: "trainTroop", troop, count }, state.now);
      if (!step.ok) throw new Error(step.error);
      return step.state;
    }, player(4));

  it("ses lots ensemble, jusqu'à la fin du dernier ; rien pour une autre", () => {
    const state = queued(["hunter", 3], ["swift", 2], ["hunter", 4]);
    const last = birthLines(state, "fr").at(-1)?.holes;
    expect(growthOf(state, "hunter", "fr")).toEqual({ count: 7, ...last });
    expect(growthOf(state, "swift", "fr")?.count).toBe(2);
    expect(growthOf(state, "armored", "fr")).toBeNull();
  });

  it("six lots en file : une seule heure est mise en forme, aucune pour une sorte absente (F-16)", () => {
    const formats = (state: PlayerState, troop: TroopId): number => {
      const format = vi.spyOn(Intl, "DateTimeFormat");
      growthOf(state, troop, "fr");
      const made = format.mock.calls.length;
      format.mockRestore();
      return made;
    };
    const pair = [
      ["swift", 1],
      ["hunter", 2],
    ] as const;
    const six = queued(...pair, ...pair, ...pair);
    expect(birthLines(six, "fr")).toHaveLength(6);
    expect(formats(six, "hunter")).toBeGreaterThan(0);
    expect(formats(six, "hunter")).toBe(formats(queued(["hunter", 1]), "hunter"));
    expect(formats(six, "armored")).toBe(0);
  });
});
