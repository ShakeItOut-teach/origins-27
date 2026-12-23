import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { cutTrips } from "../game/cutTrips";
import { hunt, raid, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { translate } from "../game/text";
import type * as UseFrame from "../game/useFrame";
import { CutSheets } from "./CutSheets";
import { CutTable } from "./CutTable";
import { MapTrips } from "./MapTrips";
import { FRAME, mapProps } from "./mapView.fixture";
import { MapView } from "./MapView";

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => FRAME,
}));

const noop = (): void => undefined;
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const map = (state: PlayerState, world = true): string =>
  renderToStaticMarkup(createElement(MapView, { ...mapProps(world), state }));

function sheet(state: PlayerState): string {
  return renderToStaticMarkup(
    createElement(CutSheets, {
      state,
      lang: "fr",
      showPrey: true,
      showWorld: true,
      showPredators: true,
      open: { type: "marches" },
      onMoved: noop,
      onOpen: noop,
      onOrder: () => true,
      onOpenStore: noop,
    }),
  );
}

describe("les marches sur la carte", () => {
  it("le bouton n'existe qu'avec la première sortie (F-03), et porte le compte", () => {
    expect(map(troopPlayer())).not.toContain('data-testid="cut-marches"');
    expect(map({ ...troopPlayer(), tier: 3 }, false)).not.toContain('data-testid="cut-marches"');
    const html = map(sent(troopPlayer(), trip(0), hunt(0)));
    expect(html).toMatch(/aria-label="Mes marches · 2\/3"[^>]*data-testid="cut-marches"/);
    expect(html).toContain(`2/${String(BALANCE.sorties.places)}</span>`);
  });

  it("le tableau porte le même bouton", () => {
    const table = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(CutTable, {
          state,
          lang: "fr",
          show: { prey: true, world: true, predators: true },
          sort: "trip",
          onSort: noop,
          onOpen: noop,
          onBack: noop,
        }),
      );
    expect(table(troopPlayer())).not.toContain('data-testid="cut-marches"');
    expect(table(sent(troopPlayer(), trip(0)))).toContain('data-testid="cut-marches"');
  });

  it("trois trajets mélangés se dessinent ensemble, chacun sous sa propre clé", () => {
    const state = sent(troopPlayer(), trip(0), trip(1), raid(0));
    expect(count(map(state), /data-testid="cut-trip"/g)).toBe(3);
    const trips = cutTrips(state);
    const tree = MapTrips({
      isTimed: () => true,
      trips,
      lang: "fr",
      home: { x: 0, y: 0 },
      placed: new Map(trips.map((entry, index) => [entry.target, { x: 90, y: 90 * index }])),
    });
    const keys = tree.map((child) => (isValidElement(child) ? child.key : null));
    expect(new Set(keys).size).toBe(3);
  });

  it("de près, le minuteur est dans l'étiquette de la cible ; de loin, sur le trajet", () => {
    const state = sent(troopPlayer(), trip(0));
    expect(count(map(state), /data-testid="map-trip-time"/g)).toBe(1);
    expect(map(state)).not.toContain('role="timer"');
    const [first] = cutTrips(state);
    if (first === undefined) throw new Error("trajet attendu");
    const far = renderToStaticMarkup(
      createElement(
        "div",
        null,
        MapTrips({
          isTimed: () => true,
          trips: [first],
          lang: "fr",
          home: { x: 0, y: 0 },
          placed: new Map([[first.target, { x: 40, y: 0 }]]),
        }),
      ),
    );
    expect(far).toContain('role="timer"');
  });

  it("la fiche : une ligne par marche, son rappel, et ce qui reste", () => {
    const html = sheet(sent(troopPlayer(), trip(0), hunt(0), raid(0)));
    expect(html).toContain('data-testid="marches-sheet"');
    expect(count(html, /data-testid="march-row"/g)).toBe(3);
    expect(count(html, /data-testid="march-recall"/g)).toBe(3);
    expect(html).toMatch(/data-testid="marches-left">Vos 3 marches sont déjà en cours/);
  });

  it("chaque rappel dit de quelle marche il parle à voix haute", () => {
    const html = sheet(sent(troopPlayer(), trip(0), raid(0)));
    const labels = [...html.matchAll(/aria-label="(Rappeler · [^"]+)"/g)].map((found) => found[1]);
    expect(new Set(labels).size).toBe(2);
  });

  it("la dernière marche rentrée, la fiche n'a plus rien à montrer", () => {
    expect(sheet(troopPlayer())).toBe("");
    expect(translate("fr", "map.layer.marches")).toBe("Mes marches");
  });
});
