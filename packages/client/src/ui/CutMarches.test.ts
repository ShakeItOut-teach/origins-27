import { oceanRivals, playerCell, reachableDeposits, sortieArrival } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { cutTrips } from "../game/cutTrips";
import { hunt, PARTY, raid, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { roadTo } from "../game/tripRoad";
import type { Road } from "../game/tripRoad";
import { swimScene } from "../game/tripScene";
import type { TripGround } from "../game/tripScene";
import { timeDown, timeSpot } from "../game/tripTime";
import type { TripRoom } from "../game/tripTime";
import type * as UseFrame from "../game/useFrame";
import { CutSheets } from "./CutSheets";
import { CutTable } from "./CutTable";
import { MapTrips } from "./MapTrips";
import { FRAME, mapProps } from "./mapView.fixture";
import { MapView } from "./MapView";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => FRAME,
}));

const START_SPAN = 16;
const mapCss = readSheet("../ui/MapView.css");
const tripsCss = readSheet("../ui/MapTrips.css");
const swimCss = readSheet("../ui/MapSwim.css");
const tokensCss = readSheet("../theme/tokens.css");
const ROOM: TripRoom = {
  camera: { x: 0, y: 0, span: 100 },
  frame: FRAME,
  scene: {
    solid: [],
    tools: { tools: 2, zoom: 2, dock: 3 },
    line: [],
    zones: [],
    column: String,
    row: String,
  },
};
const CELL = FRAME.width / ROOM.camera.span;
const OPEN: TripGround = {
  home: { x: 0, y: 0 },
  cell: CELL,
  isFar: true,
  places: [],
  buttons: [],
  homeRing: 64,
  ring: 52,
  room: null,
  isShut: false,
};
const straight = (to: { readonly x: number; readonly y: number }): Road =>
  roadTo({
    to: { x: to.x * CELL, y: to.y * CELL },
    cell: CELL,
    half: 29,
    blocks: [],
    label: null,
    taken: [],
    room: null,
  });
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
    expect(count(map(state), /data-icon="approach"/g)).toBe(3);
    expect(count(map(state), /data-testid="map-swim"/g)).toBe(1);
    const trips = cutTrips(state);
    const placed = new Map(trips.map(({ target }, index) => [target, { x: 90, y: 90 * index }]));
    const tree = MapTrips({
      isTimed: () => true,
      room: ROOM,
      trips,
      swims: swimScene(trips, placed, OPEN),
      lang: "fr",
      home: { x: 0, y: 0 },
      placed,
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
    const placed = new Map([[first.target, { x: 40, y: 0 }]]);
    const far = renderToStaticMarkup(
      createElement(
        "div",
        null,
        MapTrips({
          isTimed: () => true,
          room: ROOM,
          trips: [first],
          swims: swimScene([first], placed, OPEN),
          lang: "fr",
          home: { x: 0, y: 0 },
          placed,
        }),
      ),
    );
    expect(far).toContain('role="timer"');
  });

  it("à la vue de départ, une cible hors de l'écran garde son temps, à l'écran, sur le trajet", () => {
    const base = troopPlayer();
    const from = playerCell(base);
    const away = ({ x, y }: { readonly x: number; readonly y: number }): number =>
      Math.hypot(x - from.x, y - from.y);
    const [far] = [...oceanRivals(base)].sort((a, b) => away(b) - away(a));
    if (far === undefined) throw new Error("rival attendu");
    const state = sent(base, { type: "sendRaid", rival: far.id, party: PARTY });
    const html = map(state);
    expect(count(html, /role="timer"/g)).toBe(1);
    const place = /<span class="map-trip-time"[^>]*style="--x:([^;]+);--y:([^;"]+)/.exec(html);
    const home = playerCell(state);
    const [x, y] = [Number(place?.[1]) - home.x, Number(place?.[2]) - home.y];
    expect(Math.abs(x)).toBeLessThan(START_SPAN / 2);
    expect(Math.abs(y)).toBeLessThan(START_SPAN);
    expect(Math.hypot(x, y)).toBeLessThan(away(far));
    const ahead = x * (far.x - home.x) + y * (far.y - home.y);
    expect(ahead / (Math.hypot(x, y) * away(far))).toBeGreaterThan(0.7);
  });

  it("une cible restée sans nom garde son temps, sur le trajet", () => {
    const said = [4, 61, 97, 190, 250, 433].map((slot) => {
      const gone = sent(troopPlayer(), raid(0));
      const sorties = gone.sorties.map((out) =>
        out.type === "raid" ? { ...out, rival: "bot:9999" } : out,
      );
      const html = map({ ...gone, slot, sorties });
      const start = html.indexOf('data-testid="map-guest"');
      const guest = html.slice(start, html.indexOf("</button>", start));
      const onTrip = count(html, /role="timer"/g);
      expect(start).toBeGreaterThan(0);
      expect(onTrip + count(guest, /data-testid="map-trip-time"/g)).toBe(1);
      return onTrip;
    });
    expect(said).toContain(1);
  });

  it("une cible sur la case du joueur : le temps se pose sur sa cellule", () => {
    const home = { x: 3, y: -2 };
    const trips = cutTrips(sent(troopPlayer(), raid(0)));
    const placed = new Map(trips.map(({ target }) => [target, home]));
    const [swim] = swimScene(trips, placed, { ...OPEN, home }).trips;
    if (swim === undefined) throw new Error("trajet attendu");
    expect(swim.road.long).toBe(0);
    for (const reach of [0, 0.5, 1]) {
      const down = timeDown(swim, reach);
      expect(down).toBeGreaterThan(0);
      expect(down).toBeLessThan(FRAME.height / 2);
      expect(timeSpot({ home, road: swim.road, reach, text: "3 min 53", down }, ROOM)).toEqual(
        home,
      );
    }
  });

  it("le temps reste à l'écran, hors des boutons, où que soit le groupe", () => {
    for (let turn = 0; turn < 24; turn += 1) {
      const angle = (turn * Math.PI) / 12;
      const to = { x: Math.cos(angle) * 200, y: Math.sin(angle) * 200 };
      for (const reach of [0, 0.5, 1]) {
        const way = { home: { x: 0, y: 0 }, road: straight(to), reach, text: "3 min 53", down: 28 };
        const at = timeSpot(way, ROOM);
        const [x, y] = [at.x * CELL + FRAME.width / 2, at.y * CELL + FRAME.height / 2 + 28];
        expect(x).toBeGreaterThan(50);
        expect(x).toBeLessThan(FRAME.width - 50);
        expect(y).toBeGreaterThan(14);
        expect(y).toBeLessThan(FRAME.height - 14);
        const isClear = Math.abs(x - FRAME.width / 2) >= 80 || Math.abs(y - FRAME.height / 2) >= 45;
        expect(isClear, `la cellule du joueur, sens ${String(turn)}`).toBe(true);
      }
    }
  });

  it("les cellules nagent sous la cellule et sous leur cible, et laissent passer le doigt", () => {
    const layer = (css: string, selector: string): number => {
      const name = /z-index: var\((--[a-z-]+)\)/.exec(ruleOf(css, selector))?.[1] ?? "";
      return Number(new RegExp(`${name}: (\\d+);`).exec(tokensCss)?.[1]);
    };
    const swim = layer(swimCss, ".map-swim");
    expect(swim).toBeLessThan(layer(mapCss, ".map-spot"));
    expect(swim).toBeLessThan(layer(mapCss, ".map-home"));
    expect(layer(tripsCss, ".map-trip-time")).toBeGreaterThan(layer(mapCss, ".map-home"));
    expect(ruleOf(swimCss, ".map-swim")).toContain("pointer-events: none");
    const html = map(sent(troopPlayer(), trip(0)));
    const [swims, home] = ["map-swim", "map-home-ocean"].map((id) =>
      html.indexOf(`data-testid="${id}"`),
    );
    expect(swims).toBeGreaterThan(-1);
    expect(swims).toBeLessThan(home ?? -1);
  });

  it("les cellules n'ont leur toile qu'avec un trajet, et plus de niveau à côté d'elles", () => {
    expect(map(troopPlayer())).not.toContain("map-swim");
    const html = map(sent(troopPlayer(), hunt(0), raid(0)));
    expect(count(html, /<canvas[^>]*aria-hidden="true" data-testid="map-swim"/g)).toBe(1);
    expect(html).not.toContain('data-testid="troop-rank"');
    expect(html).not.toContain("data-troop-glyph");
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
    expect(count(html, /data-icon="approach"/g)).toBe(1);
    expect(count(html, /data-testid="map-swim"/g)).toBe(1);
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
