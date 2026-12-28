import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ICON_NAMES, LAYER_ICONS, namesAt, SIDE_NAMES, tableNames } from "../game/cutIcons";
import { TABLE_ICONS } from "../game/cutText";
import { cutTargets } from "../game/cutTargets";
import { FORECAST_LEGEND_ICONS } from "../game/forecastLegend";
import { SHOW_ALL, toggleLayer } from "../game/mapFilter";
import { formatDuration, translate } from "../game/text";
import { CutLegend } from "./CutLegend";
import { CutMomentCard } from "./CutMomentCard";
import { CutTargetSheet } from "./CutTargetSheet";
import { map, state } from "./mapView.fixture";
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

const show = { prey: true, world: true, predators: true };
const targets = cutTargets(state, show);

function drawnIn(files: RegExp): Set<string> {
  const drawn = new Set<string>();
  for (const file of disk.readdirSync(new URL("./", import.meta.url))) {
    if (!files.test(file)) continue;
    const text = disk.readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
    for (const [attr] of text.matchAll(
      /<(?:LineIcon[^>]*?name|RoundTool[^>]*?icon)=(?:"[^"]+"|\{[^}]*\})/g,
    )) {
      for (const [, name] of attr.matchAll(/(?:name=|icon=|[?:]\s*)"([a-zA-Z]+)"/g))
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
        onTable: null,
        onGoTo: null,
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
        onTable: null,
        onGoTo: null,
      }),
    );
    expect(html).toContain('data-icon="help"');
    expect(html).toContain('aria-label="Légende"');
    expect(html).not.toContain(">Légende<");
  });

  it("il ne nomme que ce qui est débloqué (F-03) : la chasse, puis l'océan", () => {
    const first = namesAt(ICON_NAMES, 3).map((entry) => entry.icon);
    for (const icon of ["cell", "slide", "route", "harvest"]) expect(first).not.toContain(icon);
    const before = namesAt(ICON_NAMES, 5).map((entry) => entry.icon);
    for (const icon of ["cell", "slide"]) expect(before).not.toContain(icon);
    for (const icon of ["route", "harvest"]) expect(before).toContain(icon);
    const known = namesAt(ICON_NAMES, 9).map((entry) => entry.icon);
    for (const icon of ["cell", "slide", "route", "harvest"]) expect(known).toContain(icon);
    const later = ["spy", "goto", "deposit", "layers", "zoomIn"] as const;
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

  it("chaque icône posée par la carte, la fiche et le tableau est nommée par le « ? » (G-60)", () => {
    const named = new Set<string>(ICON_NAMES.map((entry) => entry.icon));
    const drawn = drawnIn(/^(Cut|Map|Drop|Ocean|Target).*(?<!\.test)\.tsx$/);
    // Le bouton du « ? » lui-même : il s'ouvre et se ferme, il ne se nomme pas.
    for (const own of ["help", "close"]) drawn.delete(own);
    expect(drawn.has("alert")).toBe(true);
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
    const shown = [
      ...Object.values(TABLE_ICONS),
      ...["approach", "clash", "homeward", "rest", "route", "defense"],
      "map",
    ];
    expect(shown.filter((icon) => !table.has(icon))).toEqual([]);
    for (const icon of ["zoomIn", "zoomOut", "goto", "layers", "zones", "cell"]) {
      expect(table.has(icon)).toBe(false);
    }
  });

  it("« Changer de zone » a son propre dessin, pas celui de la remontée (G-04)", () => {
    const named = ICON_NAMES.find((entry) => entry.name === "cut.icon.rise")?.icon;
    expect(named).toBe("zones");
    const [, button = ""] = map(true).split('data-testid="cut-rise"');
    expect(/data-icon="(\w+)"/.exec(button)?.[1]).toBe(named);
    for (const lang of ["fr", "en"] as const) {
      expect(translate(lang, "state.moveOtherZone")).toMatch(/aux flèches|with the arrows/);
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

describe("la fiche d'une cible", () => {
  it("la fiche d'un prédateur vaincu dit quand il revient (G-38)", () => {
    const found = targets.find((target) => target.kind === "predator");
    if (found?.kind !== "predator") throw new Error("aucun prédateur");
    const { id } = found;
    const away = {
      ...state,
      placeReadyAt: { ...state.placeReadyAt, [id]: state.now + 90 * 60_000 },
    };
    const again = cutTargets(away, show).find((target) => target.id === id);
    if (again === undefined) throw new Error("le prédateur a disparu");
    const sheet = renderToStaticMarkup(
      createElement(CutTargetSheet, {
        state: away,
        lang: "fr",
        target: again,
        onClose: () => undefined,
        onOrder: () => false,
      }),
    );
    expect(sheet).toContain(`Vaincu · revient dans ${formatDuration(90 * 60_000, "fr")}`);
  });

  it("le haut de la fiche dit le camp par sa forme, jamais par une icône au trait (G-01, G-57)", () => {
    for (const target of targets) {
      const head = renderToStaticMarkup(createElement(TargetHead, { target, lang: "fr" }));
      expect(head).toContain(`data-testid="cut-side-shape" data-side="${target.side}"`);
      expect(head).not.toContain("data-icon=");
    }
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
