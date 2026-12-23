import { reachableDeposits, sortieArrival } from "@o27/core";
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

  it("« Mes marches » arrive au-dessus des autres boutons du coin, qui ne bougent pas (G-51)", () => {
    const corner = (state: PlayerState): string[] =>
      [...map(state).matchAll(/data-testid="(cut-marches|auto-harvest|cut-you)"/g)].map(
        ([, id = ""]) => id,
      );
    const rest = ["cut-you", "auto-harvest"];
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

  it("un lieu visé dit l'aller et le retour par une icône", () => {
    const state = sent(troopPlayer(), trip(0));
    const [out] = state.sorties;
    if (out?.type !== "expedition") throw new Error("récolte attendue");
    const spot = (now: number): string => {
      const html = map({ ...state, now });
      const from = html.lastIndexOf("<button", html.indexOf('data-testid="map-trip-time"'));
      return html.slice(from, html.indexOf("</button>", from));
    };
    const [going, back] = [spot(state.now), spot(sortieArrival(out) + 1000)];
    expect(going).toMatch(/data-testid="map-trip-mark"><svg[^>]*data-icon="approach"/);
    expect(back).toMatch(/data-testid="map-trip-mark"><svg[^>]*data-icon="homeward"/);
  });

  it("au combat, la proie garde son nom et montre le choc", () => {
    const state = sent(troopPlayer(), hunt(0));
    const [out] = state.sorties;
    if (out?.type !== "hunt") throw new Error("chasse attendue");
    const html = map({ ...state, now: out.arrivesAt + 1000 });
    const from = html.lastIndexOf("<button", html.indexOf('data-testid="map-trip-mark"'));
    const prey = html.slice(from, html.indexOf("</button>", from));
    expect(prey).toMatch(/data-testid="map-trip-mark"><svg[^>]*data-icon="clash"/);
    const label = prey.slice(prey.indexOf('class="map-label'));
    expect(label).toContain(translate("fr", `prey.${out.kind}.name`));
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
