import { createPlayer } from "@o27/core";
import type { Order } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Rubric, Tab } from "./tabs";
import { HOMES } from "./tabs";
import { arrivalTabs, useArrival } from "./useArrival";
import type { ArrivalView } from "./useArrival";

const born = createPlayer(1, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 10, slot: 4 });
const opened = { ...born, heroes: { ...born.heroes, arrival: born.heroes.arrival - 1 } };
const OPEN: readonly Tab[] = ["heroes", "cell", "map"];

describe("la barre de l'arrivée (ADR 0147)", () => {
  it("avant le premier coffre, seuls les Héros se présentent ; après, l'onglet suivant", () => {
    expect(arrivalTabs(OPEN, [], born)).toEqual({ bar: ["heroes"], fresh: "heroes" });
    expect(arrivalTabs(OPEN, ["heroes"], born)).toEqual({ bar: ["heroes"], fresh: null });
    expect(arrivalTabs(OPEN, ["heroes"], opened)).toEqual({
      bar: ["heroes", "cell"],
      fresh: "cell",
    });
  });

  it("les onglets vus pas encore lus : tous les onglets ouverts, aucun annoncé", () => {
    expect(arrivalTabs(OPEN, null, born)).toEqual({ bar: OPEN, fresh: null });
  });

  it("le tuto en cours montre l'onglet où il mène", () => {
    expect(arrivalTabs(OPEN, ["heroes"], born, { need: ["map"] }).bar).toEqual(["heroes", "map"]);
  });

  it("un onglet annoncé et jamais ouvert reste seul nouveau quand un autre s'ouvre", () => {
    const met: readonly Tab[] = ["heroes", "cell", "map"];
    const all: readonly Tab[] = ["cell", "map", "heroes", "stories", "more"];
    const view = arrivalTabs(all, met, opened, { told: ["more"] });
    expect(view).toEqual({ bar: ["cell", "map", "heroes", "more"], fresh: "more" });
    expect(arrivalTabs(OPEN, met, opened, { told: ["more"] }).bar).toEqual(OPEN);
  });

  it("sous l'arrivée, aucun onglet n'est annoncé, et la barre reste la même", () => {
    const bare = arrivalTabs(OPEN, ["cell"], born);
    expect(bare).toEqual({ bar: ["heroes", "cell"], fresh: "heroes" });
    expect(arrivalTabs(OPEN, ["cell"], born, { covered: true })).toEqual({ ...bare, fresh: null });
  });
});

/** Le hook dans un rendu : ce qu'il montre, et ce que fait « Naître » touché. */
function renderArrival(): { view: ArrivalView; sent: Order[]; went: [Tab, Rubric][] } {
  const sent: Order[] = [];
  const went: [Tab, Rubric][] = [];
  const seen: { view?: ArrivalView } = {};
  const Probe = () => {
    seen.view = useArrival({
      state: born,
      store: {
        send: (order) => {
          sent.push(order);
          return { ok: true, state: born, events: [] };
        },
        isReady: () => true,
      },
      open: OPEN,
      here: { tab: "heroes", rubric: null },
      hue: 0,
      go: (tab, rubric) => went.push([tab, rubric]),
      clock: () => 0,
    });
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  if (seen.view === undefined) throw new Error("le hook n'a pas rendu");
  return { view: seen.view, sent, went };
}

describe("l'arrivée branchée sur l'écran", () => {
  it("une partie neuve s'ouvre couverte par l'arrivée", () => {
    expect(renderArrival().view.covered).toBe(true);
  });

  it("« Naître » fait naître la cellule de son pigment et mène aux Héros", () => {
    const { view, sent, went } = renderArrival();
    view.screen.onBorn(view.screen.suggested);
    expect(sent).toEqual([{ type: "choosePigment", pigment: view.screen.suggested }]);
    expect(went).toEqual([["heroes", HOMES.heroes]]);
  });
});
