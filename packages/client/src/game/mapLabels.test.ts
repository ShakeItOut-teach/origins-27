import { describe, expect, it } from "vitest";
import { HOME_PX, RING_PX, standOut } from "./mapLabels";

const HOME = { x: 0, y: 0 };
const none: ReadonlySet<string> = new Set();
const name = (item: { readonly id: string }): string => item.id;
const spot = (id: string, x: number, y: number) => ({ id, x, y });

describe("ce qui se dresse sur l'océan sans se chevaucher", () => {
  it("deux êtres trop proches : le premier garde son anneau, l'autre reste un point", () => {
    const found = standOut([spot("a", 10, 0), spot("b", 11, 0)], 20, HOME, none, name).standing;
    expect(found.map(({ item }) => item.id)).toEqual(["a"]);
  });

  it("assez loin, les deux se dressent", () => {
    const found = standOut([spot("a", 10, 0), spot("b", 14, 0)], 20, HOME, none, name).standing;
    expect(found).toHaveLength(2);
    expect(4 * 20).toBeGreaterThan(RING_PX);
  });

  it("rien ne couvre votre cellule", () => {
    expect(standOut([spot("a", 1, 0)], 20, HOME, none, name).standing).toEqual([]);
    expect(20).toBeLessThan(HOME_PX);
  });

  it("la cible d'une sortie se dresse toujours, avec son nom, avant toutes les autres", () => {
    const items = [spot("a", 10, 0), spot("b", 11, 0)];
    const [first, ...rest] = standOut(items, 20, HOME, new Set(["b"]), name).standing;
    expect(first).toMatchObject({ item: { id: "b" } });
    expect(first?.label).not.toBeNull();
    expect(rest).toEqual([]);
  });

  it("le nom d'une cible visée se met du côté opposé à votre cellule, hors du trajet", () => {
    const items = [spot("haut", 0, -8), spot("bas", 0, 8)];
    const { standing } = standOut(items, 20, HOME, new Set(["haut", "bas"]), name);
    expect(standing.map(({ label }) => label)).toEqual(["above", "below"]);
  });

  it("un nom sans place dessous passe dessus ; sans place du tout, il se tait", () => {
    const items = [spot("milieu", 10, 0), spot("dessous", 10, 3.6)];
    const found = standOut(items, 20, HOME, none, name).standing;
    expect(found.map(({ label }) => label)).toEqual(["above", "below"]);
    const closed = standOut([...items, spot("dessus", 10, -3.6)], 20, HOME, none, name).standing;
    expect(closed.find(({ item }) => item.id === "milieu")?.label).toBeNull();
  });
});
