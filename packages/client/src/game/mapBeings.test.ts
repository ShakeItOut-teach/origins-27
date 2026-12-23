import { higherDeposits, higherRivals, oceanRadius, oceanRivals, playerCell } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { SHOW_ALL } from "./mapFilter";
import type { MapFilter } from "./mapFilter";
import {
  beingAt,
  beingTarget,
  higherBeings,
  oceanBeings,
  oceanMarks,
  rivalAtCell,
  shownBeings,
  touchedAt,
} from "./mapBeings";
import { oceanCrowd } from "./oceanScene";
import { hunt, sent, troopPlayer } from "./sorties.fixture";
import { sameMarks } from "./useSteady";

const WORLD = { prey: true, world: true, predators: true };
const state = troopPlayer();
const all = oceanBeings(state, WORLD, SHOW_ALL);
const human = (slot: number, banner: HumanCard["banner"]): HumanCard => ({
  slot,
  name: "Ragophe",
  hue: 0,
  tier: 6,
  zone: 1,
  scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
  week: 0,
  contest: 0,
  seenAt: 1,
  family: null,
  banner,
  given: 0,
  shield: 0,
});
const kinds = (beings: readonly { readonly kind: string }[]): Set<string> =>
  new Set(beings.map((being) => being.kind));

describe("les êtres de l'océan", () => {
  it("chaque rival, gisement et prédateur qu'on peut viser, du plus proche au plus loin", () => {
    expect(kinds(all)).toEqual(new Set(["rival", "deposit", "predator"]));
    expect(all.filter((being) => being.kind === "rival")).toHaveLength(oceanRivals(state).length);
    const home = playerCell(state);
    const far = all.map((being) => Math.hypot(being.x - home.x, being.y - home.y));
    expect(far).toEqual([...far].sort((a, b) => a - b));
  });

  it("un calque éteint cache les siens, et eux seuls", () => {
    const quiet = oceanBeings(state, WORLD, { ...SHOW_ALL, rivals: false, allies: false });
    expect(kinds(quiet)).toEqual(new Set(["deposit", "predator"]));
    const bare = oceanBeings(state, WORLD, { ...SHOW_ALL, deposits: false });
    expect(kinds(bare)).toEqual(new Set(["rival", "predator"]));
    expect(kinds(oceanBeings(state, { ...WORLD, predators: false }, SHOW_ALL))).not.toContain(
      "predator",
    );
  });

  it("un calque trie la liste sans la refaire", () => {
    const quiet = { ...SHOW_ALL, rivals: false };
    const shown = shownBeings(all, quiet);
    expect(shown.length).toBeLessThan(all.length);
    for (const being of shown) expect(all).toContain(being);
    expect(shown.map(({ id }) => id)).toEqual(oceanBeings(state, WORLD, quiet).map(({ id }) => id));
    expect(shownBeings(all, SHOW_ALL)).toBe(all);
  });

  it("une foule relue à l'identique ne refait pas la liste des êtres", () => {
    const seen = (card: Partial<HumanCard> = {}): PlayerState => ({
      ...state,
      crowd: { cards: [{ ...human(12, null), ...card }], taken: {} },
    });
    expect(sameMarks(oceanMarks(seen()), oceanMarks(seen()))).toBe(true);
    expect(sameMarks(oceanMarks(seen()), oceanMarks(seen({ x: 3, y: 90 })))).toBe(false);
    expect(sameMarks(oceanMarks(seen()), oceanMarks({ ...seen(), now: state.now + 60_000 }))).toBe(
      false,
    );
  });

  it("une seconde récolte au même gisement refait la liste", () => {
    const [vein] = all.filter(({ kind }) => kind === "deposit");
    if (vein === undefined) throw new Error("aucun gisement");
    const once = { ...state, taken: { [vein.id]: 5 } };
    const twice = { ...state, taken: { [vein.id]: 9 } };
    expect(sameMarks(oceanMarks(once), oceanMarks({ ...once, taken: { [vein.id]: 5 } }))).toBe(
      true,
    );
    expect(sameMarks(oceanMarks(once), oceanMarks(twice))).toBe(false);
  });

  it("un être garde le même identifiant sur la carte et dans sa fiche", () => {
    for (const being of all.slice(0, 40)) {
      expect(beingTarget(state, being)).toMatchObject({ id: being.id, side: being.side });
    }
  });

  it("plus haut, chaque point garde son camp et son calque", () => {
    const [ally, other] = higherRivals(state).map(({ id }) => Number(id.slice(2)));
    const { alliance } = state;
    if (ally === undefined || other === undefined || alliance === null) throw new Error("personne");
    const cards = [human(ally, alliance.banner), human(other, null)];
    const crowded = { ...state, crowd: { cards } };
    const sides = (filter: MapFilter): string[] =>
      higherBeings(crowded, WORLD, filter).map(({ side }) => side);
    const count = (found: readonly string[], side: string): number =>
      found.filter((one) => one === side).length;
    expect(count(sides(SHOW_ALL), "pvp")).toBe(1);
    expect(count(sides(SHOW_ALL), "ally")).toBeGreaterThan(0);
    expect(count(sides({ ...SHOW_ALL, allies: false }), "ally")).toBe(0);
    expect(count(sides({ ...SHOW_ALL, allies: false }), "pvp")).toBe(1);
    expect(count(sides({ ...SHOW_ALL, rivals: false }), "ally")).toBe(
      count(sides(SHOW_ALL), "ally"),
    );
    expect(count(sides({ ...SHOW_ALL, rivals: false }), "pvp")).toBe(0);
  });

  it("plus haut aussi, un gisement vidé disparaît", () => {
    const [vein] = higherDeposits(state);
    if (vein === undefined) throw new Error("aucun gisement plus haut");
    const seen = (from: PlayerState): boolean =>
      higherBeings(from, WORLD, SHOW_ALL).some(({ x, y }) => x === vein.x && y === vein.y);
    expect(seen(state)).toBe(true);
    const crowd = { cards: [], taken: { [vein.id]: vein.total } };
    expect(seen({ ...state, crowd })).toBe(false);
  });
});

describe("le doigt sur l'océan", () => {
  it("un point se touche de près, jamais de loin", () => {
    const [first] = all;
    if (first === undefined) throw new Error("océan vide");
    expect(beingAt(all, { x: first.x + 0.2, y: first.y }, 1)?.id).toBe(first.id);
    expect(beingAt([first], { x: first.x + 5, y: first.y }, 1)).toBeNull();
  });

  it("l'eau touchée : l'être sous le doigt, sinon la case où déménager, sinon rien", () => {
    const [first] = all;
    if (first === undefined) throw new Error("océan vide");
    const spot = { x: first.x + 0.4, y: first.y };
    const free = { reach: 1, moving: true };
    expect(touchedAt(all, spot, free)).toEqual({ kind: "being", id: first.id });
    expect(touchedAt([], { x: 3.4, y: -7.6 }, free)).toEqual({
      kind: "cell",
      cell: { x: 3, y: -8 },
    });
    expect(touchedAt([], { x: oceanRadius() + 2, y: 0 }, free)).toBeNull();
    expect(touchedAt([], { x: 3, y: -8 }, { reach: 1, moving: false })).toBeNull();
  });

  it("une case donnée par un rapport retrouve son rival, et rien ailleurs", () => {
    const [rival] = oceanRivals(state);
    if (rival === undefined) throw new Error("aucun rival");
    expect(rivalAtCell(state, rival)?.id).toBe(rival.id);
    expect(rivalAtCell(state, { x: 9999, y: 9999 })).toBeNull();
  });
});

describe("ce qui se dresse et ce qui reste un point", () => {
  const look = { show: WORLD, lang: "fr", beings: all, touchable: true, marks: [] } as const;

  it("personne ne disparaît : dressé ou point, jamais les deux", () => {
    const { standing, small } = oceanCrowd(state, { ...look, cell: 18 });
    const tall = standing.map((stander) => (stander.item ?? stander.guest).id);
    expect(tall.length).toBeGreaterThan(0);
    expect(new Set([...tall, ...small.map((being) => being.id)]).size).toBe(all.length);
    expect(tall.length + small.length).toBe(all.length);
  });

  it("aucun nom d'eau ne s'écrit sur une case marquée", () => {
    const spot = { x: 60, y: -90 };
    const { isFree } = oceanCrowd(state, { ...look, beings: [], cell: 18, marks: [spot] });
    const near = { x: spot.x * 18, y: spot.y * 18, width: 80, height: 20 };
    expect(isFree?.(near)).toBe(false);
    expect(isFree?.({ ...near, y: near.y + 90 })).toBe(true);
  });

  it("trop loin pour le doigt, tout est point ; l'invité d'une sortie reste sur la carte", () => {
    const away = sent(state, hunt(0));
    const { standing, small, guests } = oceanCrowd(away, { ...look, cell: 1.4, touchable: false });
    expect(standing).toEqual([]);
    expect(small).toHaveLength(all.length);
    expect(guests).toHaveLength(1);
  });
});
