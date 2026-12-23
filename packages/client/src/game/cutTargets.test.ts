import {
  advance,
  cellDistance,
  createPlayer,
  DAY_MS,
  gatherOffer,
  partyOf,
  raidOffer,
} from "@o27/core";
import type { Hunt, PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  cutShown,
  cutTargets,
  CUT_LIMITS,
  TABLE_LIMITS,
  targetById,
  targetName,
  worldArt,
} from "./cutTargets";
import { CutSheets } from "../ui/CutSheets";
import { toCell, apart } from "./cutLayout";
import { cutScene, targetAt } from "./cutScene";
import { cutTrips } from "./cutTrips";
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
/** Sans plafond : chaque cible qu'on peut viser. */
const ALL_LIMITS = { rival: Infinity, deposit: Infinity, predator: Infinity };

/**
 * La coupe de l'océan (ADR 0143) : une seule liste de cibles, moitié moins sur la coupe que dans
 * le tableau, chacune avec sa couleur, son trajet venu de son offre.
 */
describe("les cibles de la coupe", () => {
  it("avant l'océan, la coupe n'est que la goutte : des lieux et des proies, tous du monde", () => {
    const targets = cutTargets(ocean, DROP, CUT_LIMITS);
    expect(targets.length).toBeGreaterThan(0);
    expect(new Set(targets.map((target) => target.kind))).toEqual(new Set(["place", "prey"]));
    expect(targets.every((target) => target.side === "pve")).toBe(true);
    expect(
      cutTargets(ocean, { ...DROP, prey: false }, CUT_LIMITS).some((t) => t.kind === "prey"),
    ).toBe(false);
  });

  it("l'océan ouvert ajoute rivaux, gisements et prédateurs, dans leurs plafonds", () => {
    const targets = cutTargets(ocean, WORLD, CUT_LIMITS);
    const count = (kind: string) => targets.filter((target) => target.kind === kind).length;
    expect(count("rival")).toBeGreaterThan(0);
    expect(count("rival")).toBeLessThanOrEqual(CUT_LIMITS.rival);
    expect(count("deposit")).toBeLessThanOrEqual(CUT_LIMITS.deposit);
    expect(count("predator")).toBeLessThanOrEqual(CUT_LIMITS.predator);
  });

  it("le tableau en montre au moins autant, les plus proches d'abord", () => {
    const cut = cutTargets(ocean, WORLD, CUT_LIMITS);
    const table = cutTargets(ocean, WORLD, TABLE_LIMITS);
    expect(table.length).toBeGreaterThan(cut.length);
    const trips = table.map((target) => target.durationMs);
    expect(trips).toEqual([...trips].sort((a, b) => a - b));
  });

  it("chaque cible a sa gravure et un nom", () => {
    for (const target of cutTargets(ocean, WORLD, TABLE_LIMITS)) {
      expect(target.art).toMatch(/^\/monde\/[a-zA-Z0-9-]+\.webp$/);
      expect(targetName(target, "fr").length).toBeGreaterThan(0);
    }
  });

  it("le décor des zones et les cibles prennent leurs gravures au même endroit", () => {
    expect(worldArt("place-carcass")).toBe("/monde/place-carcass.webp");
  });

  it("une cible lointaine où une sortie est en route reste sur la coupe", () => {
    const table = cutTargets(ocean, WORLD, TABLE_LIMITS);
    const far = table[table.length - 1];
    if (far === undefined) throw new Error("aucune cible");
    expect(cutTargets(ocean, WORLD, CUT_LIMITS).some((t) => t.id === far.id)).toBe(false);
    expect(cutShown(ocean, WORLD, [far.id]).some((t) => t.id === far.id)).toBe(true);
  });

  it("une cible hors des listes du tableau, visée par une sortie, reste sur la coupe et se retrouve", () => {
    const all = cutTargets(ocean, WORLD, ALL_LIMITS);
    const table = cutTargets(ocean, WORLD, TABLE_LIMITS);
    const beyond = all.find((target) => !table.some((shown) => shown.id === target.id));
    if (beyond === undefined) throw new Error("aucune cible au-delà du tableau");
    expect(cutShown(ocean, WORLD, [beyond.id]).some((t) => t.id === beyond.id)).toBe(true);
    expect(targetById(ocean, WORLD, beyond.id)?.id).toBe(beyond.id);
    expect(targetById(ocean, WORLD, "inconnue")).toBeUndefined();
  });

  it("une cible cherchée par son identifiant est celle de la liste sans plafond, débloquée ou non", () => {
    for (const target of cutTargets(ocean, WORLD, ALL_LIMITS)) {
      expect(targetById(ocean, WORLD, target.id)).toEqual(target);
    }
    const rival = cutTargets(ocean, WORLD, CUT_LIMITS).find((target) => target.kind === "rival");
    if (rival === undefined) throw new Error("aucun rival");
    // Avant l'océan, un rival n'existe pas à l'écran (F-03).
    expect(targetById(ocean, DROP, rival.id)).toBeUndefined();
  });

  it("la fiche d'une cible lointaine ne calcule que l'offre de cette cible, à chaque tic (F-16)", () => {
    const all = cutTargets(ocean, WORLD, ALL_LIMITS);
    const table = cutTargets(ocean, WORLD, TABLE_LIMITS);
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

  it("la cible d'une marche reste sur la coupe jusqu'au retour : gisement vidé, gisement expiré, prédateur parti", () => {
    const targets = cutTargets(ocean, WORLD, ALL_LIMITS);
    const vein = targets.find((target) => target.kind === "deposit");
    const prowler = targets.find((target) => target.kind === "predator");
    if (vein?.kind !== "deposit" || prowler === undefined) throw new Error("cibles attendues");
    const ready = { ...ocean, energy: 20, troops: partyOf({ hunter: 9 }) };
    const away = sent(
      ready,
      { type: "gather", deposit: vein.id },
      { type: "huntPredator", predator: prowler.id, party: partyOf({ hunter: 9 }) },
    );
    const placed = (state: PlayerState): string[] =>
      cutScene(state, WORLD).placed.map((entry) => entry.target.id);
    const emptied = { ...away, taken: { [vein.id]: vein.deposit.total } };
    const returnsAt = ocean.now + 4 * DAY_MS;
    const slow = emptied.sorties.map((sortie) => ({ ...sortie, returnsAt }));
    const expired = { ...emptied, now: ocean.now + 3 * DAY_MS, sorties: slow };
    for (const state of [away, emptied, expired]) {
      expect(placed(state)).toEqual(expect.arrayContaining([vein.id, prowler.id]));
    }
    const back = placed({ ...expired, sorties: [] });
    expect(back).not.toContain(vein.id);
    expect(back).not.toContain(prowler.id);
    expect(targetById({ ...expired, sorties: [] }, WORLD, vein.id)).toBeUndefined();
    expect(targetById(expired, DROP, prowler.id)).toBeUndefined();
  });

  it("la fiche des marches ne recalcule aucune offre d'une cible déjà sur la coupe (F-16)", () => {
    const party = partyOf({ hunter: 9 });
    const ready = advance({ ...ocean, energy: 20, troops: party }, ocean.now).state;
    const near = cutTargets(ready, WORLD, CUT_LIMITS);
    const deposit = near.find((target) => target.kind === "deposit");
    const rival = near.find((target) => target.kind === "rival" && target.side !== "ally");
    if (deposit === undefined || rival === undefined) throw new Error("cibles attendues");
    const state = sent(
      ready,
      { type: "gather", deposit: deposit.id },
      { type: "sendRaid", rival: rival.id, party },
    );
    const { placed } = cutScene(state, WORLD);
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
        shown: (id) => placed.find((entry) => entry.target.id === id)?.target ?? null,
        onOpen: () => undefined,
        onOrder: () => true,
        onOpenStore: () => undefined,
      }),
    );
    expect(html.match(/data-testid="march-row"/g)).toHaveLength(2);
    expect(vi.mocked(raidOffer)).not.toHaveBeenCalled();
    expect(vi.mocked(gatherOffer)).not.toHaveBeenCalled();
  });

  it("une case demandée par un rapport retrouve le rival qui s'y trouve, et rien ailleurs", () => {
    const placed = cutScene(ocean, WORLD).placed;
    const rival = placed.map((entry) => entry.target).find((target) => target.kind === "rival");
    if (rival?.kind !== "rival") throw new Error("aucun rival");
    expect(targetAt(placed, { x: rival.rival.x, y: rival.rival.y })?.id).toBe(rival.id);
    expect(targetAt(placed, { x: 9999, y: 9999 })).toBeNull();
  });
});

describe("les sorties sur la coupe", () => {
  it("sans sortie, rien ne marche", () => {
    expect(cutTrips(ocean)).toEqual([]);
  });

  it("une chasse avance vers sa proie, combat, puis revient, au plus trois silhouettes", () => {
    const prey = cutTargets(ocean, DROP, CUT_LIMITS).find((target) => target.kind === "prey");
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
    expect(at(now)).toMatchObject({ kind: "hunt", target: prey.id, phase: "out", leftMs: 60_000 });
    expect(at(now)?.troops.length).toBeLessThanOrEqual(3);
    expect(at(now + 70_000)).toMatchObject({ phase: "fight", leftMs: 0 });
    expect(at(now + 120_000)).toMatchObject({ phase: "back", leftMs: 60_000 });
    expect(cutTrips({ ...ocean, now: now + 200_000, sorties: [done] })).toEqual([]);
    const reach = [now - 30_000, now, now + 30_000].map((time) => at(time)?.reach ?? -1);
    expect(reach).toEqual([...reach].sort((a, b) => a - b));
  });

  it("la scène place votre cellule dans votre zone, et chaque cible tout près de sa case", () => {
    const scene = cutScene(ocean, WORLD);
    const mine = scene.bands.find((band) => band.mine);
    if (mine === undefined) throw new Error("pas de zone");
    expect(scene.frame.r0).toBeGreaterThan(mine.rFrom);
    expect(scene.frame.r0).toBeLessThan(mine.rTo);
    for (const { target, at } of scene.placed) {
      if (target.kind !== "rival") continue;
      const back = toCell(scene.frame, at);
      expect(cellDistance(back, target.rival)).toBeLessThanOrEqual(8);
    }
  });

  it("aucune cible n'en touche une autre, ni votre cellule, et aucune n'est retirée", () => {
    const scene = cutScene(ocean, WORLD);
    expect(scene.placed).toHaveLength(cutShown(ocean, WORLD, []).length);
    const all = [{ u: 0, r: scene.frame.r0 }, ...scene.placed.map((entry) => entry.at)];
    for (const [index, one] of all.entries()) {
      for (const other of all.slice(index + 1)) expect(apart(one, other)).toBe(true);
    }
  });

  it("les calques cachent rivaux, gisements et marches, jamais votre cellule ni les lieux", () => {
    const none = { marches: false, allies: false, rivals: false, deposits: false };
    const kinds = cutScene(ocean, WORLD, none).placed.map((entry) => entry.target.kind);
    expect(kinds).not.toContain("rival");
    expect(kinds).not.toContain("deposit");
    expect(kinds).toContain("place");
    expect(cutScene(ocean, WORLD, none).trips).toEqual([]);
  });
});
