import { oceanRivals, playerCell } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placeLine } from "../game/coords";
import { dockTools, topTools } from "../game/mapTools";
import { declared } from "../game/sheetRules";
import { raid, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { readSheet } from "../game/tokenSheet.fixture";
import type * as UseFrame from "../game/useFrame";
import { FRAME, map, state, stubShelf } from "./mapView.fixture";

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => FRAME,
}));

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const has = (html: string, testId: string): boolean => html.includes(`data-testid="${testId}"`);
const button = (html: string, testId: string): string => {
  const from = html.slice(html.indexOf(`data-testid="${testId}"`));
  return from.slice(0, from.indexOf("</button>"));
};

beforeEach(() => {
  stubShelf();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la goutte, de près", () => {
  it("avant l'océan, elle est seule : sa cellule, des lieux, des proies, rien de l'océan (F-03)", () => {
    const html = map(false);
    expect(has(html, "map-drop-view")).toBe(true);
    expect(has(html, "map-home")).toBe(true);
    expect(has(html, "cut-target-place")).toBe(true);
    expect(has(html, "cut-target-prey")).toBe(true);
    for (const later of [
      "map-ocean-view",
      "zoom-in",
      "zoom-out",
      "coords-go-open",
      "cut-rise",
      "cut-you",
      "cut-target-rival",
    ]) {
      expect(has(html, later), later).toBe(false);
    }
  });

  it("l'océan ouvert, elle disparaît, et rien n'y ramène", () => {
    const html = map(true);
    for (const gone of ["map-drop-view", "map-home", "map-to-drop", "map-to-ocean"]) {
      expect(has(html, gone), gone).toBe(false);
    }
  });
});

const placedDepths = (html: string): readonly number[] => {
  const from = html.slice(html.lastIndexOf("<div", html.indexOf('data-testid="map-layer"')));
  const depths: number[] = [];
  let depth = 0;
  for (const [tag, close, inside = ""] of from.matchAll(/<(\/?)[a-zA-Z]+((?:"[^"]*"|[^">])*)>/g)) {
    if (close === "/") depth -= 1;
    else {
      if (/style="[^"]*--x:/.test(inside)) depths.push(depth);
      if (!tag.endsWith("/>") && !/^<(?:img|input|br)\b/.test(tag)) depth += 1;
    }
    if (depth === 0) break;
  }
  return depths;
};

describe("un zoom ne recalcule que la place des repères (F-16)", () => {
  it("la taille d'une case, réécrite à chaque image, s'arrête au premier enfant d'un repère", () => {
    const css = readSheet("../ui/MapView.css");
    expect(declared(css, ".map-spot, .map-dot, .map-home, .map-mark", "top")).toContain("--cell");
    expect(declared(css, ".map-layer > * > *", "--cell")).toBe("0px");
  });

  it("tout ce qui se place par sa case est donc posé à même la couche", () => {
    const move = { x: 12, y: -40, startsAt: state.now, arrivesAt: state.now + 7_200_000 };
    for (const [mark, one] of [
      ['data-testid="move-target"', { ...state, move }],
      ['data-testid="map-dot"', { ...state, slot: 190 }],
      ['role="timer"', { ...sent(troopPlayer(), raid(0)), slot: 190 }],
    ] as const) {
      const html = map(true, { state: one });
      expect(html).toContain(mark);
      expect(new Set(placedDepths(html)), mark).toEqual(new Set([1]));
    }
  });
});

describe("l'océan, vu d'en haut", () => {
  it("il s'ouvre sur votre cellule, avec ses outils à la vue", () => {
    const html = map(true);
    for (const tool of [
      "map-ocean-view",
      "map-home-ocean",
      "zoom-in",
      "zoom-out",
      "cut-rise",
      "cut-legend-open",
      "cut-you",
      "auto-harvest",
      "map-line",
    ]) {
      expect(has(html, tool), tool).toBe(true);
    }
    const { x, y } = playerCell(state);
    const home = html.slice(html.lastIndexOf("<button", html.indexOf('"map-home-ocean"')));
    expect(home.slice(0, 600)).toContain(`--x:${String(x)};--y:${String(y)}`);
  });

  it("la ligne du bas garde son texte, ses chiffres en Plex Mono", () => {
    const html = map(true);
    const from = html.slice(html.indexOf('data-testid="map-line"'));
    const line = from.slice(from.indexOf(">") + 1, from.indexOf("</p>"));
    expect(line.replace(/<[^>]+>/g, "")).toBe(placeLine("fr", playerCell(state), state.zone));
    expect(line).toMatch(/^Abysses · <span>[^<]*m<\/span> · <span>\d+\u00a0[EO]<\/span> · <span>/);
  });

  it("l'invité de la goutte dit à voix haute le temps écrit sous son nom", () => {
    const html = map(false, { state: { ...sent(troopPlayer(), raid(0)), tier: 5 } });
    const from = html.lastIndexOf("<button", html.indexOf('data-testid="map-guest"'));
    const guest = html.slice(from, html.indexOf("</button>", from));
    const time = /data-testid="map-trip-time">.*?<\/svg>([^<]+)</.exec(guest)?.[1] ?? "";
    expect(time).toMatch(/\d/);
    expect(/aria-label="([^"]+)"/.exec(guest)?.[1]).toContain(time);
  });

  it("les lieux et les proies de la goutte vivent autour de votre cellule, tous là au départ", () => {
    const kinds = (html: string): number => count(html, /data-testid="cut-target-(place|prey)"/g);
    expect(kinds(map(true))).toBe(kinds(map(false)));
    expect(map(true)).not.toMatch(/data-testid="cut-target-(place|prey)"[^>]*data-away/);
  });

  it("chaque rival dressé est à sa vraie case, jamais poussé à côté", () => {
    const html = map(true);
    const shown = [
      ...html.matchAll(
        /style="--x:(-?\d+);--y:(-?\d+)"[^>]*data-testid="cut-target-rival" data-id="([^"]+)"/g,
      ),
    ];
    expect(shown.length).toBeGreaterThan(0);
    for (const [, x, y, id] of shown) {
      const rival = oceanRivals(state).find((one) => one.id === id);
      expect([rival?.x, rival?.y]).toEqual([Number(x), Number(y)]);
    }
  });

  it("chaque être dit son camp à voix haute et par sa forme, jamais par une icône (G-01, G-57)", () => {
    const html = map(true);
    expect(html).toMatch(/aria-label="[^"]+, Le monde, [^"]+"/);
    const rival = button(html, "cut-target-rival");
    expect(rival).toMatch(/data-testid="cut-side-shape" data-side="(pve|pvp|ally)"/);
    expect(rival).not.toMatch(/data-icon="(wild|rival|ally)"/);
  });

  it("la place réservée compte chaque bouton affiché", () => {
    const out = sent(troopPlayer(), trip(0));
    const home = { ...out, sorties: [] };
    for (const world of [true, false]) {
      for (const [one, isOut] of [
        [out, true],
        [home, false],
      ] as const) {
        const html = map(world, { state: one });
        const between = (from: string, to: string): string =>
          html.slice(html.indexOf(`class="${from}"`), html.indexOf(to));
        const buttons = (part: string): number => count(part, /<button/g);
        const kept = world && !isOut ? 1 : 0;
        expect(buttons(between("map-tools", 'class="map-dock"'))).toBe(topTools(one, world).length);
        expect(buttons(html.slice(html.indexOf('class="map-dock"'))) + kept).toBe(
          dockTools(one, world).length,
        );
      }
    }
  });

  it("un être resté en point est un bouton nommé (F-11)", () => {
    const html = map(true, { state: { ...state, slot: 190 } });
    const dots = html.match(/<button[^>]*data-testid="map-dot"[^>]*>/g) ?? [];
    expect(dots.length).toBeGreaterThan(0);
    for (const dot of dots) expect(dot).toMatch(/aria-label="[^"]+, (Le monde|Joueurs), [^"]+"/);
    expect(map(false)).not.toContain("map-dot");
  });

  it("les gravures ne se chargent qu'une fois la carte montrée (F-15)", () => {
    const images = map(true).match(/<img [^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(image).toContain('loading="lazy"');
  });

  it("rien ne s'y ouvre par un appui long caché (G-19)", () => {
    expect(map(true)).not.toContain('aria-haspopup="menu"');
    expect(map(false)).not.toContain('aria-haspopup="menu"');
  });

  it("le déménagement en cours se voit à sa case, avec l'heure d'arrivée", () => {
    const moving: PlayerState = {
      ...state,
      move: { x: 12, y: -40, startsAt: state.now, arrivesAt: state.now + 7_200_000 },
    };
    const html = map(true, { state: moving });
    expect(html).toMatch(/style="--x:12;--y:-40" data-testid="move-target"/);
    expect(html).toContain("Arrivée à ");
    expect(has(map(true), "move-target")).toBe(false);
  });
});
