import { createPlayer } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Place } from "./tabs";
import { useBuildingArrival } from "./useBuildingArrival";

const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
const state = { ...base, tier: 12, organelles: { ...base.organelles, wall: 2 } };

/**
 * Le hook dans un rendu : le bâtiment est touché au premier passage, l'onglet change aussitôt,
 * et l'on lit ce que montre le passage suivant.
 */
function arrivedWith(id: OrganelleId): {
  shown: OrganelleId | null;
  here: Place;
  opened: string[];
} {
  let here: Place = { tab: "cell", rubric: null };
  let touched = false;
  let shown: OrganelleId | null = null;
  const opened: string[] = [];
  const Probe = () => {
    const arrival = useBuildingArrival(state, here, {
      go: (tab, rubric) => {
        here = { tab, rubric: rubric ?? null };
      },
      select: (opening) => opened.push(opening),
    });
    shown = arrival.id;
    if (!touched) {
      touched = true;
      arrival.touch(id);
    }
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return { shown, here, opened };
}

describe("le hook du toucher des bâtiments (ADR 0125)", () => {
  it("la Paroi touchée mène à la défense, et son bandeau s'y montre", () => {
    expect(arrivedWith("wall")).toEqual({
      shown: "wall",
      here: { tab: "rivals", rubric: "defense" },
      opened: [],
    });
  });

  it("la Mitochondrie, sans page, ouvre sa fiche : ni onglet changé, ni bandeau", () => {
    expect(arrivedWith("mitochondrion")).toEqual({
      shown: null,
      here: { tab: "cell", rubric: null },
      opened: ["mitochondrion"],
    });
  });
});
