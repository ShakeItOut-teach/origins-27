import { describe, expect, it } from "vitest";
import { FORK_HEIGHT, MEDALLION, forkPaths, medallionTicks, treeForm } from "./treeShape";

describe("le cercle gradué d'un médaillon", () => {
  it("une graduation par niveau, les niveaux atteints pleins", () => {
    const ticks = medallionTicks(3, 10);
    expect(ticks).toHaveLength(10);
    expect(ticks.filter((tick) => tick.done)).toHaveLength(3);
    expect(ticks.slice(0, 3).every((tick) => tick.done)).toBe(true);
  });

  it("la première graduation est en haut, au milieu", () => {
    const [first] = medallionTicks(0, 8);
    expect(first?.x1).toBe(MEDALLION.center);
    expect(first?.y2).toBeLessThan(first?.y1 ?? 0);
  });

  it("toutes restent dans le cercle du médaillon", () => {
    for (const tick of medallionTicks(4, 12)) {
      const distance = Math.hypot(tick.x2 - MEDALLION.center, tick.y2 - MEDALLION.center);
      expect(distance).toBeLessThan(MEDALLION.radius);
    }
  });

  it("un seul niveau (un gène) : pas de graduation", () => {
    expect(medallionTicks(1, 1)).toEqual([]);
  });
});

describe("la fourche qui relie les branches au tronc", () => {
  it("une courbe par branche, partant du milieu de sa colonne, arrivant au tronc", () => {
    const paths = forkPaths(3);
    expect(paths).toHaveLength(3);
    expect(paths[0]?.startsWith("M16.67 0")).toBe(true);
    expect(paths.every((path) => path.endsWith(`50 ${String(FORK_HEIGHT)}`))).toBe(true);
  });

  it("une seule branche : un trait au milieu", () => {
    expect(forkPaths(1)[0]?.startsWith("M50 0")).toBe(true);
  });
});

describe("la forme de l'arbre", () => {
  it("une branche en quinconce, trois à l'aise, quatre serrées", () => {
    expect(treeForm(1)).toBe("single");
    expect(treeForm(3)).toBe("spread");
    expect(treeForm(4)).toBe("crowded");
  });
});
