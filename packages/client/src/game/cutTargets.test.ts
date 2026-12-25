import { advance, createPlayer, DAY_MS, gatherOffer, partyOf, raidOffer } from "@o27/core";
import type { Hunt, PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  cutTargets,
  dropTargets,
  TABLE_LIMITS,
  targetById,
  targetName,
  worldArt,
} from "./cutTargets";
import type { CutTarget } from "./cutTargets";
import { CutSheets } from "../ui/CutSheets";
import { cutTrips } from "./cutTrips";
import { SHOW_ALL } from "./mapFilter";
import { beingTarget, oceanBeings } from "./mapBeings";
import { oceanCrowd } from "./oceanScene";
import { playerLook } from "./playerLook";
import { sent } from "./sorties.fixture";

// Les vraies offres du moteur, comptées : une fiche ne calcule que la sienne (F-16).
vi.mock(import("@o27/core"), async (original) => {
  const core = await original();
  return { ...core, raidOffer: vi.fn(core.raidOffer), gatherOffer: vi.fn(core.gatherOffer) };
});

const SEASON = 1_800_000_000_000;
/** Une partie au jour 5, palier 9 : l'océan, ses rivaux, ses gisements et ses prédateurs. */
const ocean: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};
const DROP = { prey: true, world: false, predators: false };
const WORLD = { prey: true, world: true, predators: true };
const everyTarget = (state: PlayerState): CutTarget[] =>
  oceanBeings(state, WORLD, SHOW_ALL).map((being) => beingTarget(state, being));

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => { existsSync: (path: URL) => boolean };
    };
  }
).process.getBuiltinModule("node:fs");

describe("les cibles de la carte", () => {
  it("les gravures que le site d'avant demande encore sont servies (C-16)", () => {
    for (const name of ["rival-a", "rival-b"])
      expect(disk.existsSync(new URL(`../../public/monde/${name}.webp`, import.meta.url))).toBe(
        true,
      );
  });

  it("avant l'océan, il n'y a que la goutte : des lieux et des proies, tous du monde", () => {
    const targets = cutTargets(ocean, DROP);
    expect(targets.length).toBeGreaterThan(0);
    expect(new Set(targets.map((target) => target.kind))).toEqual(new Set(["place", "prey"]));
    expect(targets.every((target) => target.side === "pve")).toBe(true);
    expect(cutTargets(ocean, { ...DROP, prey: false }).some((t) => t.kind === "prey")).toBe(false);
  });

  it("l'océan ouvert ajoute rivaux, gisements et prédateurs, dans leurs plafonds, du plus proche au plus loin", () => {
    const targets = cutTargets(ocean, WORLD);
    const count = (kind: string) => targets.filter((target) => target.kind === kind).length;
    expect(count("rival")).toBeGreaterThan(0);
    expect(count("rival")).toBeLessThanOrEqual(TABLE_LIMITS.rival);
    expect(count("deposit")).toBeLessThanOrEqual(TABLE_LIMITS.deposit);
    expect(count("predator")).toBeLessThanOrEqual(TABLE_LIMITS.predator);
    const trips = targets.map((target) => target.durationMs);
    expect(trips).toEqual([...trips].sort((a, b) => a - b));
  });

  it("la goutte garde ses lieux et ses proies quand l'océan est ouvert, sans rien de l'océan", () => {
    expect(new Set(dropTargets(ocean, WORLD).map((target) => target.kind))).toEqual(
      new Set(["place", "prey"]),
    );
  });

  it("chaque cible a sa gravure ou son portrait, et un nom", () => {
    for (const target of cutTargets(ocean, WORLD)) {
      if (target.kind === "rival") expect(target.art).toEqual(playerLook(ocean, target.id));
      else expect(target.art).toMatch(/^\/monde\/[a-zA-Z0-9-]+\.webp$/);
      expect(targetName(target, "fr").length).toBeGreaterThan(0);
    }
  });

  it("le décor des zones et les cibles prennent leurs gravures au même endroit", () => {
    expect(worldArt("place-carcass")).toBe("/monde/place-carcass.webp");
  });

  it("une cible cherchée par son identifiant est celle de la liste sans plafond, débloquée ou non", () => {
    for (const target of [...dropTargets(ocean, WORLD), ...everyTarget(ocean)]) {
      expect(targetById(ocean, WORLD, target.id)).toEqual(target);
    }
    const rival = cutTargets(ocean, WORLD).find((target) => target.kind === "rival");
    if (rival === undefined) throw new Error("aucun rival");
    // Avant l'océan, un rival n'existe pas à l'écran (F-03).
    expect(targetById(ocean, DROP, rival.id)).toBeUndefined();
  });

  it("la fiche d'une cible lointaine ne calcule que l'offre de cette cible, à chaque tic (F-16)", () => {
    const all = everyTarget(ocean);
    const table = cutTargets(ocean, WORLD);
    const rival = all.find((t) => t.kind === "rival" && !table.some((s) => s.id === t.id));
    const deposit = all.find((target) => target.kind === "deposit");
    if (rival === undefined || deposit === undefined) throw new Error("aucune cible lointaine");
    vi.mocked(raidOffer).mockClear();
    vi.mocked(gatherOffer).mockClear();
    expect(targetById(ocean, WORLD, rival.id)?.id).toBe(rival.id);
    expect(vi.mocked(raidOffer)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(gatherOffer)).not.toHaveBeenCalled();
    expect(targetById(ocean, WORLD, deposit.id)?.id).toBe(deposit.id);
    expect(vi.mocked(raidOffer)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(gatherOffer)).toHaveBeenCalledTimes(1);
  });

  it("la cible d'une marche reste sur la carte jusqu'au retour : gisement vidé, gisement expiré, prédateur parti", () => {
    const targets = everyTarget(ocean);
    const vein = targets.find((target) => target.kind === "deposit");
    const prowler = targets.find((target) => target.kind === "predator");
    if (vein?.kind !== "deposit" || prowler === undefined) throw new Error("cibles attendues");
    const ready = { ...ocean, energy: 20, troops: partyOf({ hunter: 9 }) };
    const away = sent(
      ready,
      { type: "gather", deposit: vein.id },
      { type: "huntPredator", predator: prowler.id, party: partyOf({ hunter: 9 }) },
    );
    const placed = (state: PlayerState) => {
      const beings = oceanBeings(state, WORLD, SHOW_ALL);
      const look = {
        show: WORLD,
        lang: "fr",
        beings,
        cell: 18,
        touchable: true,
        marks: [],
      } as const;
      return oceanCrowd(state, look).standing.map(({ item, guest }) => item ?? guest);
    };
    const idsOf = (state: PlayerState) => placed(state).map(({ id }) => id);
    const emptied = { ...away, taken: { [vein.id]: vein.deposit.total } };
    const returnsAt = ocean.now + 4 * DAY_MS;
    const slow = emptied.sorties.map((sortie) => ({ ...sortie, returnsAt }));
    const expired = { ...emptied, now: ocean.now + 3 * DAY_MS, sorties: slow };
    for (const state of [away, emptied, expired]) {
      expect(idsOf(state)).toEqual(expect.arrayContaining([vein.id, prowler.id]));
      const { x, y } = vein.deposit;
      expect(placed(state).find(({ id }) => id === vein.id)).toMatchObject({ x, y });
    }
    const back = idsOf({ ...expired, sorties: [] });
    expect(back).not.toContain(vein.id);
    expect(back).not.toContain(prowler.id);
    expect(targetById({ ...expired, sorties: [] }, WORLD, vein.id)).toBeUndefined();
    expect(targetById(expired, DROP, prowler.id)).toBeUndefined();
  });

  it("la fiche des marches ne calcule que l'offre des cibles de ses marches (F-16)", () => {
    const party = partyOf({ hunter: 9 });
    const ready = advance({ ...ocean, energy: 20, troops: party }, ocean.now).state;
    const near = cutTargets(ready, WORLD);
    const deposit = near.find((target) => target.kind === "deposit");
    const rival = near.find((target) => target.kind === "rival" && target.side !== "ally");
    if (deposit === undefined || rival === undefined) throw new Error("cibles attendues");
    const state = sent(
      ready,
      { type: "gather", deposit: deposit.id },
      { type: "sendRaid", rival: rival.id, party },
    );
    vi.mocked(raidOffer).mockClear();
    vi.mocked(gatherOffer).mockClear();
    const html = renderToStaticMarkup(
      createElement(CutSheets, {
        state,
        lang: "fr",
        showPrey: true,
        showWorld: true,
        showPredators: true,
        open: { type: "marches" },
        onMoved: () => undefined,
        onOpen: () => undefined,
        onOrder: () => true,
        onOpenStore: () => undefined,
      }),
    );
    expect(html.match(/data-testid="march-row"/g)).toHaveLength(2);
    expect(vi.mocked(raidOffer)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(gatherOffer)).toHaveBeenCalledTimes(1);
  });
});

describe("les sorties sur la carte", () => {
  it("sans sortie, rien ne marche", () => {
    expect(cutTrips(ocean)).toEqual([]);
  });

  it("une chasse avance vers sa proie, combat, puis revient", () => {
    const prey = cutTargets(ocean, DROP).find((target) => target.kind === "prey");
    if (prey?.kind !== "prey") throw new Error("aucune proie");
    const party = partyOf();
    for (const id of TROOP_IDS) party[id] = 2;
    const now = ocean.now;
    const hunt: Hunt = {
      type: "hunt",
      prey: prey.id,
      kind: prey.prey.kind,
      power: 1,
      proteins: 0,
      energy: 0,
      restMs: 0,
      party,
      startedAt: now - 60_000,
      arrivesAt: now + 60_000,
      resolveAt: now + 90_000,
      returnsAt: now + 180_000,
      outcome: null,
      cancelled: false,
    };
    const done: Hunt = { ...hunt, outcome: { won: true, struck: true, losses: partyOf() } };
    const at = (time: number) =>
      cutTrips({ ...ocean, now: time, sorties: [time < hunt.resolveAt ? hunt : done] })[0];
    expect(at(now)).toMatchObject({ party, target: prey.id, phase: "out", leftMs: 60_000 });
    expect(at(now + 70_000)).toMatchObject({ phase: "fight", leftMs: 0 });
    expect(at(now + 120_000)).toMatchObject({ phase: "back", leftMs: 60_000 });
    expect(cutTrips({ ...ocean, now: now + 200_000, sorties: [done] })).toEqual([]);
    const reach = [now - 30_000, now, now + 30_000].map((time) => at(time)?.reach ?? -1);
    expect(reach).toEqual([...reach].sort((a, b) => a - b));
  });
});
