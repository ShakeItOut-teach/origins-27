import { applyOrder, createPlayer } from "@o27/core";
import type { Order } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import type { Rubric, Tab } from "./tabs";
import { arrivalTabs, useArrival } from "./useArrival";
import type { ArrivalView } from "./useArrival";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const born = createPlayer(1, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 10, slot: 4 });
const OPEN: readonly Tab[] = ["cell", "evolve", "map"];

describe("la barre de l'arrivée (ADR 0147)", () => {
  it("pendant le guide, seuls les onglets déjà vus et celui où il mène ; après, le suivant se présente (ADR 0279)", () => {
    expect(arrivalTabs(OPEN, ["cell"], { guided: true })).toEqual({ bar: ["cell"], fresh: null });
    expect(arrivalTabs(OPEN, ["cell"], { guided: true, need: ["map"] })).toEqual({
      bar: ["cell", "map"],
      fresh: null,
    });
    expect(arrivalTabs(OPEN, ["cell"])).toEqual({
      bar: ["cell", "evolve"],
      fresh: "evolve",
    });
  });

  it("les onglets vus pas encore lus : tous les onglets ouverts, aucun annoncé", () => {
    expect(arrivalTabs(OPEN, null)).toEqual({ bar: OPEN, fresh: null });
  });

  it("le tuto en cours montre l'onglet où il mène", () => {
    expect(arrivalTabs(OPEN, ["cell", "evolve"], { need: ["map"] }).bar).toEqual(OPEN);
  });

  it("un onglet annoncé et jamais ouvert reste seul nouveau quand un autre s'ouvre", () => {
    const met: readonly Tab[] = ["cell", "evolve", "map"];
    const all: readonly Tab[] = ["cell", "evolve", "map", "stories", "season"];
    const view = arrivalTabs(all, met, { told: ["season"] });
    expect(view).toEqual({ bar: ["cell", "evolve", "map", "season"], fresh: "season" });
    expect(arrivalTabs(OPEN, met, { told: ["season"] }).bar).toEqual(OPEN);
  });

  it("sous l'arrivée, aucun onglet n'est annoncé, et la barre reste la même", () => {
    const bare = arrivalTabs(OPEN, ["cell"]);
    expect(bare).toEqual({ bar: ["cell", "evolve"], fresh: "evolve" });
    expect(arrivalTabs(OPEN, ["cell"], { covered: true })).toEqual({
      ...bare,
      fresh: null,
    });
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
      guide: { on: false, tabs: [] },
      open: OPEN,
      here: { tab: "cell", rubric: null },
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

  it("« Naître » fait naître la cellule de son pigment et mène à sa cellule, où le guide l'attend", () => {
    const { view, sent, went } = renderArrival();
    view.screen.onBorn(view.screen.suggested);
    expect(sent).toEqual([{ type: "choosePigment", pigment: view.screen.suggested }]);
    expect(went).toEqual([["cell", "slide"]]);
  });
});

describe("la fenêtre d'accueil du guide après la naissance (ADR 0235)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("l'écran est pris jusqu'à la réponse, puis rendu : le tuto et le lien d'un ami attendent", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
      },
    });
    let state = born;
    const live = mountLive(
      () =>
        useArrival({
          state,
          store: {
            send: (order) => {
              const result = applyOrder(state, order, state.now);
              if (result.ok) state = result.state;
              return result;
            },
            isReady: () => true,
          },
          ...{
            guide: { on: false, tabs: [] },
            open: OPEN,
            here: { tab: "cell", rubric: null },
            hue: 0,
          },
          ...{ go: () => undefined, clock: () => 0 },
        }),
      null,
    );
    const view = () => live.tree() as ArrivalView;
    const seen = () => [view().covered, view().welcome.due, view().busy];
    expect(seen()).toEqual([true, false, true]);
    view().screen.onBorn(view().screen.suggested);
    expect(seen()).toEqual([false, true, true]);
    view().welcome.answer();
    expect(seen()).toEqual([false, false, false]);
    live.unmount();
  });
});
