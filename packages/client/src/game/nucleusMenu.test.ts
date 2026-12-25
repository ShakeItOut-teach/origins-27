import { GESTURES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NucleusMenu } from "../ui/NucleusMenu";
import { keptOpen } from "./keptOpen";
import {
  MENU_GESTURES,
  menuChoice,
  menuEntries,
  menuKey,
  menuSpot,
  menuTrigger,
  NUCLEUS_AT,
  shownNucleus,
} from "./nucleusMenu";
import type { MenuEntry } from "./nucleusMenu";
import { ARRANGE_OPENS_WITH, TABLE_OPENS_WITH } from "./slideLook";
import type { SlideLook } from "./slideLook";
import { elementTier } from "./unlock";

const TIERS = Array.from({ length: 30 }, (_, tier) => tier);
const tierOf = elementTier;

describe("le menu du noyau (ADR 0150) : ses entrées et leurs paliers", () => {
  it("avant le palier de l'ancien Arranger, pas de menu du tout", () => {
    const arrange = tierOf(ARRANGE_OPENS_WITH);
    for (const tier of TIERS.filter((one) => one < arrange)) {
      expect(menuEntries(tier, "world"), String(tier)).toEqual([]);
    }
  });

  it("couleurs, fond, remettre en place au palier de l'ancien Arranger ; la vue en tableau, à celui de l'ancienne bascule, en tête", () => {
    const arrange = tierOf(ARRANGE_OPENS_WITH);
    const table = tierOf(TABLE_OPENS_WITH);
    expect(arrange).toBeLessThan(table);
    expect(menuEntries(arrange, "world")).toEqual(["colors", "stain", "reset"]);
    expect(menuEntries(table - 1, "world")).toEqual(["colors", "stain", "reset"]);
    expect(menuEntries(table, "world")).toEqual(["table", "colors", "stain", "reset"]);
  });

  it("depuis le tableau, la première entrée ramène à la lame", () => {
    const table = tierOf(TABLE_OPENS_WITH);
    expect(menuEntries(table, "table")).toEqual(["slide", "colors", "stain", "reset"]);
  });

  it("chaque entrée choisie est comptée par un geste que le serveur connaît (règle C-17)", () => {
    const names = new Set<string>(GESTURES);
    for (const gesture of Object.values(MENU_GESTURES)) expect(names.has(gesture)).toBe(true);
    expect(MENU_GESTURES.table).toBe("cellTable");
    expect(new Set(Object.values(MENU_GESTURES)).size).toBe(5);
  });
});

describe("où se pose le menu", () => {
  const screen = { width: 375, height: 812 };
  const size = { width: 260, height: 200 };

  it("sous le noyau, centré sur lui", () => {
    const spot = menuSpot({ left: 157, top: 300, width: 60, height: 60 }, size, screen);
    expect(spot.top).toBe(368);
    expect(spot.left + size.width / 2).toBe(187);
  });

  it("au-dessus s'il n'y a pas la place dessous ; jamais hors de l'écran", () => {
    const low = menuSpot({ left: 0, top: 700, width: 60, height: 60 }, size, screen);
    expect(low.top).toBe(700 - 8 - 200);
    expect(low.left).toBeGreaterThanOrEqual(8);
    const cramped = menuSpot({ left: 0, top: 100, width: 60, height: 60 }, size, {
      width: 375,
      height: 300,
    });
    expect(cramped.top).toBe(8);
  });
});

describe("le menu au clavier (règle F-11)", () => {
  it("les flèches tournent d'une entrée à l'autre ; début et fin ; Échap et Tab ferment", () => {
    expect(menuKey("ArrowDown", 0, 4)).toBe(1);
    expect(menuKey("ArrowDown", 3, 4)).toBe(0);
    expect(menuKey("ArrowUp", 0, 4)).toBe(3);
    expect(menuKey("ArrowUp", -1, 4)).toBe(3);
    expect(menuKey("ArrowDown", -1, 4)).toBe(0);
    expect(menuKey("Home", 2, 4)).toBe(0);
    expect(menuKey("End", 0, 4)).toBe(3);
    expect(menuKey("Escape", 1, 4)).toBe("close");
    expect(menuKey("Tab", 1, 4)).toBe("close");
    expect(menuKey("a", 1, 4)).toBeNull();
  });

  it("un rôle menu, une entrée par ligne, chacune un verbe", () => {
    const entries: MenuEntry[] = ["table", "colors", "stain", "reset"];
    const markup = renderToStaticMarkup(
      createElement(NucleusMenu, {
        lang: "fr",
        entries,
        anchor: {} as HTMLElement,
        onChoose: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(markup).toContain('role="menu"');
    expect(markup).toContain('aria-label="Réglages de la lame"');
    expect(markup.match(/role="menuitem"/g)).toHaveLength(4);
    expect(markup).toMatch(
      /Voir en tableau[\s\S]*Changer les couleurs des organites[\s\S]*Changer le fond de la lame[\s\S]*Remettre en place/,
    );
    const back = renderToStaticMarkup(
      createElement(NucleusMenu, {
        lang: "en",
        entries: ["slide"],
        anchor: {} as HTMLElement,
        onChoose: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(back).toContain("See the slide");
  });
});

describe("le bouton qui ouvre le menu le dit à voix haute (règle F-11)", () => {
  it("qu'il ouvre un menu, s'il est ouvert, et sa touche", () => {
    const open = (): void => undefined;
    expect(menuTrigger(open, false)).toEqual({
      "aria-haspopup": "menu",
      "aria-expanded": false,
      "aria-keyshortcuts": "Shift+F10",
    });
    expect(menuTrigger(open, true)["aria-expanded"]).toBe(true);
  });

  it("avant le palier du menu, il ne dit rien", () => {
    expect(menuTrigger(null, true)).toEqual({});
  });
});

describe("le noyau que l'on voit", () => {
  const page = (...there: readonly string[]) => ({
    querySelector: ((selector: string) =>
      there.includes(selector) ? selector : null) as unknown as Document["querySelector"],
  });

  it("celui du tableau s'il est là, sinon celui de la lame, sinon aucun", () => {
    expect(shownNucleus(page(NUCLEUS_AT.table, NUCLEUS_AT.slide))).toBe(NUCLEUS_AT.table);
    expect(shownNucleus(page(NUCLEUS_AT.slide))).toBe(NUCLEUS_AT.slide);
    expect(shownNucleus(page())).toBeNull();
  });
});

describe("ce que fait chaque entrée choisie", () => {
  const look: SlideLook = {
    layout: { nucleus: { x: 0.6, y: 1 } },
    wash: { nucleus: "cobalt" },
    stain: "plain",
  };

  it("« remettre en place » vide la disposition, garde couleurs et fond, revient à la lame", () => {
    expect(menuChoice("reset", look)).toEqual({
      gesture: MENU_GESTURES.reset,
      view: "world",
      look: { ...look, layout: {} },
      panel: null,
    });
  });

  it("« tableau » passe en tableau, « lame » revient à la lame, sans toucher à l'aspect", () => {
    expect(menuChoice("table", look)).toMatchObject({ view: "table", look: null, panel: null });
    expect(menuChoice("slide", look)).toMatchObject({ view: "world", look: null, panel: null });
  });

  it("« couleurs » et « fond » ouvrent leur panneau, sur la lame", () => {
    expect(menuChoice("colors", look)).toMatchObject({
      view: "world",
      look: null,
      panel: "colors",
    });
    expect(menuChoice("stain", look)).toMatchObject({ view: "world", look: null, panel: "stain" });
  });

  it("chaque entrée compte son geste", () => {
    for (const entry of Object.keys(MENU_GESTURES) as MenuEntry[]) {
      expect(menuChoice(entry, look).gesture).toBe(MENU_GESTURES[entry]);
    }
  });
});

describe("un réglage de la lame ouvert (G-18)", () => {
  it("il reste ouvert sur la lame montrée, et se ferme pour de bon ailleurs : il ne revient pas seul", () => {
    for (const panel of ["colors", "stain"] as const) {
      expect(keptOpen(panel, true)).toBe(panel);
      expect(keptOpen(panel, false)).toBeNull();
    }
    expect(keptOpen(null, true)).toBeNull();
  });
});
