import { describe, expect, it } from "vitest";
import { HOME_PX, LABEL_HIGH, RING_PX, standOut, TIME_HIGH } from "./mapLabels";

const HOME = { x: 0, y: 0 };
const none: ReadonlySet<string> = new Set();
const name = (item: { readonly id: string }): string => item.id;
const LOOK = { cell: 20, home: HOME, aimed: none, nameOf: name };
const spot = (id: string, x: number, y: number) => ({ id, x, y });

describe("ce qui se dresse sur l'océan sans se chevaucher", () => {
  it("deux êtres trop proches : le premier garde son anneau, l'autre reste un point", () => {
    const found = standOut([spot("a", 10, 0), spot("b", 11, 0)], LOOK).standing;
    expect(found.map(({ item }) => item.id)).toEqual(["a"]);
  });

  it("assez loin, les deux se dressent", () => {
    const found = standOut([spot("a", 10, 0), spot("b", 14, 0)], LOOK).standing;
    expect(found).toHaveLength(2);
    expect(4 * 20).toBeGreaterThan(RING_PX);
  });

  it("rien ne couvre votre cellule", () => {
    expect(standOut([spot("a", 1, 0)], LOOK).standing).toEqual([]);
    expect(20).toBeLessThan(HOME_PX);
  });

  it("la cible d'une sortie se dresse toujours, avec son nom, avant toutes les autres", () => {
    const items = [spot("a", 10, 0), spot("b", 11, 0)];
    const [first, ...rest] = standOut(items, { ...LOOK, aimed: new Set(["b"]) }).standing;
    expect(first).toMatchObject({ item: { id: "b" } });
    expect(first?.label).not.toBeNull();
    expect(rest).toEqual([]);
  });

  it("le nom d'une cible visée se met du côté opposé à votre cellule, hors du trajet", () => {
    const items = [spot("haut", 0, -8), spot("bas", 0, 8)];
    const { standing } = standOut(items, { ...LOOK, aimed: new Set(["haut", "bas"]) });
    expect(standing.map(({ label }) => label)).toEqual(["above", "below"]);
  });

  it("une cible visée réserve la hauteur de son nom et de son temps", () => {
    const [aimed] = standOut([spot("bas", 0, 8)], { ...LOOK, aimed: new Set(["bas"]) }).standing;
    expect(aimed?.box?.height).toBe(LABEL_HIGH + TIME_HIGH);
    expect(TIME_HIGH).toBe(20);
  });

  it("un nom sans place d'un côté passe de l'autre ; sans place du tout, il se tait", () => {
    const items = [spot("milieu", 10, 0), spot("dessous", 10, 3.6)];
    const found = standOut(items, LOOK).standing;
    expect(found.map(({ label }) => label)).toEqual(["above", "below"]);
    const closed = standOut([...items, spot("dessus", 10, -3.6)], LOOK).standing;
    expect(closed.find(({ item }) => item.id === "milieu")?.label).toBeNull();
  });

  it("un nom ne se pose pas sur un être resté en point : il change de côté", () => {
    const [alone] = standOut([spot("grand", 10, 0)], LOOK).standing;
    expect(alone?.label).toBe("below");
    const items = [spot("grand", 10, 0), spot("point", 10, 2)];
    const { standing } = standOut(items, LOOK);
    expect(standing.map(({ item, label }) => [item.id, label])).toEqual([["grand", "above"]]);
  });

  it("une place gardée ne reçoit ni anneau ni nom", () => {
    const kept = [{ x: 200, y: 0, width: 60, height: 60 }];
    const { standing, isFree } = standOut([spot("a", 10, 0)], { ...LOOK, kept });
    expect(standing).toEqual([]);
    expect(isFree({ x: 210, y: 10, width: 10, height: 10 })).toBe(false);
  });
});
