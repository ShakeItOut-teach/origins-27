import { createPlayer } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement, useState } from "react";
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

/**
 * Le joueur touche la Paroi, puis va ailleurs, puis revient sur la défense par ses onglets : ce
 * que montre chaque passage. Chaque passage en demande un autre, comme un nouveau rendu de l'App.
 */
function leaveAndComeBack(): (OrganelleId | null)[] {
  let here: Place = { tab: "cell", rubric: null };
  const seen: (OrganelleId | null)[] = [];
  const Probe = () => {
    const [step, setStep] = useState(0);
    const arrival = useBuildingArrival(state, here, {
      go: (tab, rubric) => {
        here = { tab, rubric: rubric ?? null };
      },
      select: () => undefined,
    });
    seen[step] = arrival.id;
    if (step === 0) arrival.touch("wall");
    if (step === 1) here = { tab: "heroes", rubric: "quests" };
    if (step === 2) here = { tab: "stories", rubric: "defense" };
    if (step < 3) setStep(step + 1);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return seen;
}

describe("le hook du toucher des bâtiments (ADR 0125)", () => {
  it("la Paroi touchée mène à la défense, et son bandeau s'y montre", () => {
    expect(arrivedWith("wall")).toEqual({
      shown: "wall",
      here: { tab: "stories", rubric: "defense" },
      opened: [],
    });
  });

  it("la Mitochondrie, sans page, ouvre sa fiche sur la lame, sans bandeau", () => {
    // Sur la lame, jamais sur une page d'évolution que l'onglet Cellule aurait retenue (ADR 0134).
    expect(arrivedWith("mitochondrion")).toEqual({
      shown: null,
      here: { tab: "cell", rubric: "slide" },
      opened: ["mitochondrion"],
    });
  });

  it("quitter la page oublie le bandeau : y revenir ne le rallume pas", () => {
    expect(leaveAndComeBack()).toEqual([null, "wall", null, null]);
  });
});
