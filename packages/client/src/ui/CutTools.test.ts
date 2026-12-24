import { FORECAST_LEGEND_ICONS } from "../game/forecastLegend";
import { createPlayer, DAY_MS, playerCell } from "@o27/core";
import type { OceanCell } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { planeFrame } from "../game/cutLayout";
import { cutScene } from "../game/cutScene";
import {
  ICON_NAMES,
  LAYER_ICONS,
  MENU_ICONS,
  namesAt,
  SIDE_NAMES,
  tableNames,
} from "../game/cutIcons";
import { TABLE_ICONS } from "../game/cutText";
import { SHOW_ALL, toggleLayer } from "../game/mapFilter";
import { formatArrival } from "../game/move";
import { formatDuration, translate } from "../game/text";
import { CutCrowd } from "./CutCrowd";
import { CutLegend } from "./CutLegend";
import { CutMarks } from "./CutMarks";
import { CutMine } from "./CutMine";
import { CutMomentCard } from "./CutMomentCard";
import { CutTargetSheet } from "./CutTargetSheet";
import { TargetHead } from "./TargetHead";

/** Les fichiers du client tels qu'ils sont écrits (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");

/** Les outils de la coupe repris de l'ancienne carte (ADR 0143) : calques, case marquée. */
const SEASON = 1_800_000_000_000;
const state = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};
const frame = planeFrame(playerCell(state), state.zone, true);
const marks = (onMove: ((cell: OceanCell) => void) | null): string =>
  renderToStaticMarkup(
    createElement(CutMarks, {
      frame,
      k: 26,
      level: "near",
      state,
      lang: "fr",
      waters: [],
      move: null,
      mark: { x: 12, y: -40 },
      onMove,
    }),
  );

function drawnIn(files: RegExp): Set<string> {
  const drawn = new Set<string>();
  for (const file of disk.readdirSync(new URL("./", import.meta.url))) {
    if (!files.test(file)) continue;
    const text = disk.readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
    for (const [attr] of text.matchAll(/<LineIcon[^>]*?name=(?:"[^"]+"|\{[^}]*\})/g)) {
      for (const [, name] of attr.matchAll(/(?:name=|[?:]\s*)"([a-zA-Z]+)"/g))
        if (name !== undefined) drawn.add(name);
    }
  }
  return drawn;
}

describe("les calques, dans la légende", () => {
  const legend = (world: boolean, filter = SHOW_ALL): string =>
    renderToStaticMarkup(
      createElement(CutLegend, {
        tier: 9,
        lang: "fr",
        view: "cut",
        world,
        inAlliance: false,
        filter,
        onFilter: () => undefined,
      }),
    );

  it("tout montré, la légende fermée ne dit rien de plus que ses pastilles", () => {
    expect(legend(true)).not.toContain('data-testid="map-filter-mark"');
  });

  it("un calque éteint se lit sur la légende fermée : combien sont montrés", () => {
    const html = legend(true, toggleLayer(SHOW_ALL, "rivals"));
    expect(html).toContain('data-testid="map-filter-mark"');
    expect(html).toContain("2/3");
  });

  it("avant l'océan, pas de calque", () => {
    expect(legend(false, toggleLayer(SHOW_ALL, "rivals"))).not.toContain(
      'data-testid="map-filter-mark"',
    );
  });
});

describe("le « ? » de la carte (règle du propriétaire du 20/12/2026)", () => {
  it("fermé, c'est un point d'interrogation, nommé à voix haute", () => {
    const html = renderToStaticMarkup(
      createElement(CutLegend, {
        tier: 9,
        lang: "fr",
        view: "cut",
        world: true,
        inAlliance: false,
        filter: SHOW_ALL,
        onFilter: () => undefined,
      }),
    );
    expect(html).toContain('data-icon="help"');
    expect(html).toContain('aria-label="Légende"');
    expect(html).not.toContain(">Légende<");
  });

  it("il ne nomme que ce qui est débloqué (F-03) : l'objectif, la terre ferme, avec l'océan", () => {
    const later = ["spy", "goto", "relocate", "deposit", "layers", "zoomIn", "power"] as const;
    const drop = namesAt(ICON_NAMES, 4).map((entry) => entry.icon);
    for (const icon of later) {
      expect(drop).not.toContain(icon);
    }
    expect(namesAt(SIDE_NAMES, 4).map((entry) => entry.side)).toEqual(["pve"]);
    const ocean = namesAt(ICON_NAMES, 9).map((entry) => entry.icon);
    for (const icon of later) {
      expect(ocean).toContain(icon);
    }
  });

  it("chaque icône posée par la coupe, la fiche et le tableau est nommée par le « ? » (G-60)", () => {
    const named = new Set<string>(ICON_NAMES.map((entry) => entry.icon));
    const drawn = drawnIn(/^(Cut|OceanCut|Target).*(?<!\.test)\.tsx$/);
    // Le bouton du « ? » lui-même : il s'ouvre et se ferme, il ne se nomme pas.
    for (const own of ["help", "close"]) drawn.delete(own);
    expect(drawn.has("power") && drawn.has("alert")).toBe(true);
    expect([...drawn].filter((icon) => !named.has(icon))).toEqual([]);
  });

  it("chaque icône posée par une fiche d'envoi est nommée par son « ? » (G-60)", () => {
    const drawn = drawnIn(
      /^(TargetForecast|Send|Party|RivalSheet|RivalReport|Prey|Defend).*(?<!\.test)\.tsx$/,
    );
    expect([...drawn]).toEqual(expect.arrayContaining(["fit", "spy", "cells"]));
    const named = new Set<string>(FORECAST_LEGEND_ICONS);
    expect([...drawn].filter((icon) => !named.has(icon))).toEqual([]);
  });

  it("le « ? » de la carte ne nomme plus « Ajouter », qu'aucun écran ne dessine (G-60)", () => {
    expect(ICON_NAMES.map((entry) => entry.icon as string)).not.toContain("add");
  });

  it("dans le tableau, il ne nomme que les icônes du tableau (G-60)", () => {
    const table = new Set<string>(tableNames(ICON_NAMES).map((entry) => entry.icon));
    // Le verdict, le minuteur d'une sortie, le tri et le retour à la coupe.
    const shown = [
      ...Object.values(TABLE_ICONS),
      ...["approach", "clash", "homeward", "rest", "route", "defense"],
      MENU_ICONS.cut,
    ];
    expect(shown.filter((icon) => !table.has(icon))).toEqual([]);
    for (const icon of ["zoomIn", "zoomOut", "goto", "layers", "rise", "power", "cell", "lock"]) {
      expect(table.has(icon)).toBe(false);
    }
  });

  it("chaque icône a son nom, et deux noms n'ont jamais le même dessin (G-04)", () => {
    const all = ICON_NAMES;
    expect(new Set(all.map((entry) => entry.icon)).size).toBe(all.length);
    // Un calque a l'icône de ce qu'il montre, nommée une seule fois.
    for (const icon of Object.values(LAYER_ICONS)) {
      expect(all.filter((entry) => entry.icon === icon)).toHaveLength(1);
    }
    const names = [...SIDE_NAMES, ...ICON_NAMES].map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
    for (const entry of all) expect(translate("en", entry.name)).not.toBe(entry.name);
  });
});

describe("les déplacements sur la coupe", () => {
  const drawn = (props: Partial<Parameters<typeof CutMarks>[0]>): string =>
    renderToStaticMarkup(
      createElement(CutMarks, {
        frame,
        k: 26,
        level: "near",
        state,
        lang: "fr",
        waters: [],
        move: null,
        mark: null,
        onMove: null,
        ...props,
      }),
    );
  const water = { u: 3, r: frame.r0 + 2 };

  it("les eaux riches portent leur nom, comme sur une carte marine ; de loin, elles se taisent", () => {
    expect(drawn({ waters: [water] })).toContain("Eaux riches");
    expect(drawn({ waters: [water] })).toContain('data-testid="rich-water"');
    expect(drawn({ waters: [water], level: "far" })).not.toContain('data-testid="rich-water"');
  });

  it("le déménagement en cours : son bout, et l'heure d'arrivée", () => {
    const arrivesAt = state.now + 2 * 3_600_000;
    const moving = { ...state, move: { x: 12, y: -40, startsAt: state.now, arrivesAt } };
    const html = drawn({ state: moving, move: water });
    expect(html).toContain('data-testid="move-target"');
    expect(html).toContain(`Arrivée à ${formatArrival(arrivesAt, state.now, "fr")}`);
    expect(drawn({ move: water })).not.toContain('data-testid="move-target"');
  });
});

describe("la case marquée", () => {
  it("quand on peut déménager, elle se touche : « Se déplacer ici » et ses coordonnées", () => {
    const html = marks(() => undefined);
    expect(html).toContain("<button");
    expect(html).toContain("Se déplacer ici");
    expect(html).toContain("12\u00A0E");
  });

  it("sinon, elle n'est qu'une marque, avec ses coordonnées", () => {
    const html = marks(null);
    expect(html).not.toContain("<button");
    expect(html).toContain('data-testid="cut-mark"');
  });
});

describe("la coupe dézoomée, tout l'océan", () => {
  it("un être seul garde la forme de son camp ; des êtres serrés, une pastille qui les compte", () => {
    const html = renderToStaticMarkup(
      createElement(CutCrowd, {
        frame,
        k: 4,
        beings: [
          { id: "a", side: "pvp", at: { u: 0, r: 20 } },
          { id: "b", side: "pvp", at: { u: 1, r: 20 } },
          { id: "c", side: "ally", at: { u: 40, r: 20 } },
        ],
      }),
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-testid="cut-crowd-pill"');
    expect(html).toMatch(/data-side="pvp"><\/i><b>2<\/b>/);
    expect(html).toMatch(/<span [^>]*data-side="ally"/);
  });
});

describe("une cible sur la coupe, un peu plus loin", () => {
  const show = { prey: true, world: true, predators: true };
  const mine = (player: typeof state, level: "near" | "mid"): string => {
    const scene = cutScene(player, show);
    return renderToStaticMarkup(
      createElement(CutMine, {
        ...scene,
        k: 26,
        level,
        state: player,
        lang: "fr",
        beings: [],
        menuShown: false,
        onOpen: () => undefined,
        onHome: () => undefined,
        onMenu: () => undefined,
      }),
    );
  };
  const placeId = cutScene(state, show).placed.find((entry) => entry.target.kind === "place")
    ?.target.id;
  if (placeId === undefined) throw new Error("aucun lieu");
  const resting = {
    ...state,
    placeReadyAt: { ...state.placeReadyAt, [placeId]: state.now + 3_600_000 },
  };
  const button = (html: string, id: string): string => {
    const from = html.slice(html.indexOf(`data-id="${id}"`));
    return from.slice(0, from.indexOf("</button>"));
  };

  it("au repos, elle le dit à voix haute et le montre par une icône, à tout zoom (G-07)", () => {
    for (const level of ["near", "mid"] as const) {
      const html = mine(resting, level);
      const at = html.lastIndexOf("<button", html.indexOf(`data-id="${placeId}"`));
      expect(html.slice(at, html.indexOf(">", at))).toMatch(/aria-label="[^"]*au repos [^"]+"/);
    }
    expect(button(mine(resting, "mid"), placeId)).toContain('data-testid="cut-rest-mark"');
    expect(button(mine(state, "mid"), placeId)).not.toContain('data-testid="cut-rest-mark"');
  });

  it("la forme de son camp double sa couleur, au coin de l'anneau ; jamais une icône au trait (G-01, G-57)", () => {
    for (const { target } of cutScene(state, show).placed) {
      const html = button(mine(state, "mid"), target.id);
      expect(html).toContain(`data-testid="cut-side-shape" data-side="${target.side}"`);
      expect(html).not.toMatch(/data-icon="(wild|rival|ally)"/);
    }
  });

  it("un prédateur garde son niveau au zoom moyen, en pilule (G-06)", () => {
    const predator = cutScene(state, show).placed.find((entry) => entry.target.kind === "predator");
    if (predator?.target.kind !== "predator") throw new Error("aucun prédateur");
    const level = String(predator.target.predator.level + 1);
    for (const zoom of ["near", "mid"] as const) {
      expect(button(mine(state, zoom), predator.target.id)).toContain(`>${level}</b>`);
    }
  });

  it("la fiche d'un prédateur vaincu dit quand il revient (G-38)", () => {
    const found = cutScene(state, show).placed.find((entry) => entry.target.kind === "predator");
    if (found?.target.kind !== "predator") throw new Error("aucun prédateur");
    const id = found.target.id;
    const away = {
      ...state,
      placeReadyAt: { ...state.placeReadyAt, [id]: state.now + 90 * 60_000 },
    };
    const again = cutScene(away, show).placed.find((entry) => entry.target.id === id);
    if (again === undefined) throw new Error("le prédateur a disparu");
    const sheet = renderToStaticMarkup(
      createElement(CutTargetSheet, {
        state: away,
        lang: "fr",
        target: again.target,
        onClose: () => undefined,
        onOrder: () => false,
      }),
    );
    expect(sheet).toContain(`Vaincu · revient dans ${formatDuration(90 * 60_000, "fr")}`);
  });

  it("le haut de la fiche dit le camp par sa forme, jamais par une icône au trait (G-01, G-57)", () => {
    for (const { target } of cutScene(state, show).placed) {
      const head = renderToStaticMarkup(createElement(TargetHead, { target, lang: "fr" }));
      expect(head).toContain(`data-testid="cut-side-shape" data-side="${target.side}"`);
      expect(head).not.toContain("data-icon=");
    }
  });

  it("votre cellule dit si le menu de la carte est ouvert (F-11)", () => {
    expect(mine(state, "near")).toMatch(/aria-expanded="false"[^>]*data-testid="map-home"/);
  });
});

describe("la carte d'un moment", () => {
  it("se ferme aussi par la croix ronde, en haut à droite (G-17)", () => {
    for (const moment of [
      { type: "ocean" } as const,
      { type: "ascent", from: 0, to: 1 } as const,
    ]) {
      const html = renderToStaticMarkup(
        createElement(CutMomentCard, {
          state,
          lang: "fr",
          moment,
          onClose: () => undefined,
          onHome: () => undefined,
        }),
      );
      expect(html).toContain('data-testid="glyph-close"');
    }
  });
});
