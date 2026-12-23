import { reachableDeposits } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TRIP_CLEAR } from "../game/cutLayout";
import { cutTrips } from "../game/cutTrips";
import { hunt, raid, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { CutSheets } from "./CutSheets";
import { CutTable } from "./CutTable";
import { CutTrips } from "./CutTrips";
import { cutProps } from "./oceanCut.fixture";
import { OceanCut } from "./OceanCut";

const noop = (): void => undefined;
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const map = (state: PlayerState, world = true): string =>
  renderToStaticMarkup(createElement(OceanCut, { ...cutProps(world, false), state }));

function sheet(state: PlayerState): string {
  return renderToStaticMarkup(
    createElement(CutSheets, {
      state,
      lang: "fr",
      showPrey: true,
      showWorld: true,
      showPredators: true,
      open: { type: "marches" },
      shown: () => null,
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

  it("« Mes marches » arrive à gauche des autres boutons du coin, qui ne bougent pas (G-51)", () => {
    const corner = (state: PlayerState): string[] =>
      [
        ...map(state).matchAll(/data-testid="(cut-marches|auto-harvest|coords-go-open|cut-you)"/g),
      ].map(([, id = ""]) => id);
    const rest = ["auto-harvest", "coords-go-open", "cut-you"];
    expect(corner(troopPlayer())).toEqual(rest);
    expect(corner(sent(troopPlayer(), trip(0)))).toEqual(["cut-marches", ...rest]);
  });

  it("le tableau porte le même bouton", () => {
    const table = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(CutTable, {
          state,
          lang: "fr",
          show: { prey: true, world: true, predators: true },
          sort: "trip",
          menuShown: false,
          onSort: noop,
          onOpen: noop,
          onMenu: noop,
          onCut: noop,
        }),
      );
    expect(table(troopPlayer())).not.toContain('data-testid="cut-marches"');
    expect(table(sent(troopPlayer(), trip(0)))).toContain('data-testid="cut-marches"');
  });

  it("trois trajets mélangés se dessinent ensemble, chacun sous sa propre clé", () => {
    const state = sent(troopPlayer(), trip(0), trip(1), raid(0));
    expect(count(map(state), /data-testid="cut-trip"/g)).toBe(3);
    const trips = cutTrips(state);
    const tree = CutTrips({
      trips,
      lang: "fr",
      you: { x: 0, y: 0 },
      placed: new Map(trips.map((entry, index) => [entry.target, { x: 90, y: 90 * index }])),
    });
    if (!isValidElement<{ children: ReactNode[] }>(tree)) throw new Error("trajets attendus");
    const keys = tree.props.children.map((child) => (isValidElement(child) ? child.key : null));
    expect(new Set(keys).size).toBe(3);
  });

  it("une récolte qui vide son gisement garde son trajet", () => {
    const home = troopPlayer();
    const [vein] = reachableDeposits(home);
    if (vein === undefined) throw new Error("gisement attendu");
    const away = sent(home, { type: "gather", deposit: vein.id });
    const html = map({ ...away, taken: { [vein.id]: vein.total } });
    expect(count(html, /data-testid="cut-trip"/g)).toBe(1);
    const card = sheet({ ...away, taken: { [vein.id]: vein.total } });
    expect(card).toMatch(/<button[^>]*class="cut-row"/);
  });

  it("au départ, un groupe se voit au bord de la cellule, pas dessous", () => {
    const [first] = cutTrips(sent(troopPlayer(), trip(0)));
    if (first === undefined) throw new Error("trajet attendu");
    const html = renderToStaticMarkup(
      createElement(CutTrips, {
        trips: [{ ...first, reach: 0 }],
        lang: "fr",
        you: { x: 0, y: 0 },
        placed: new Map([[first.target, { x: 400, y: 0 }]]),
      }),
    );
    expect(html).toContain(`class="cut-trip-group" style="left:${String(TRIP_CLEAR)}px;top:0px"`);
  });

  it("la fiche : une ligne par marche, son rappel, et ce qui reste", () => {
    const html = sheet(sent(troopPlayer(), trip(0), hunt(0), raid(0)));
    expect(html).toContain('data-testid="marches-sheet"');
    expect(count(html, /data-testid="march-row"/g)).toBe(3);
    expect(count(html, /data-testid="march-recall"/g)).toBe(3);
    expect(html).toMatch(
      /role="img" aria-label="Vos 3 marches sont déjà en cours[^"]*" data-testid="marches-left"><svg.*?<\/svg>3\/3<\/p>/,
    );
    expect(html).not.toContain(">Vos 3 marches");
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
