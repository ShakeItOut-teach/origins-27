import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { queuedHereFact } from "../game/cellFacts";
import { sheetHasLegend, sheetLegend } from "../game/sheetLegend";
import { BuildingNote } from "./BuildingNote";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CostLine } from "./CostLine";
import { LineFact } from "./LineFact";
import { SheetLegend } from "./SheetLegend";
import { SheetLevel } from "./SheetLevel";

/**
 * La fiche d'un organite en icônes et en chiffres (G-60) : le niveau en pilule, le chantier en
 * cours (marteau, chronomètre, cadran), la file, le prix et la durée ; chaque chose dit sa phrase
 * aux lecteurs d'écran ; un « ? » nomme les icônes de la fiche, et aucune autre.
 */
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const MINUTE = 60_000;

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, nucleus: 4, mitochondrion: 3 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 0 },
    ...more,
  };
}

const building = {
  organelle: "mitochondrion" as const,
  toLevel: 4,
  endsAt: NOW + 24 * MINUTE,
  helped: false,
};

/** Le texte vu à l'écran, balises retirées. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("la fiche d'un organite en icônes (G-60)", () => {
  it("le niveau : une pilule, le chiffre seul ; « Niveau 5 » à voix haute", () => {
    const html = renderToStaticMarkup(createElement(SheetLevel, { lang: "fr", level: 5 }));
    expect(html).toContain('aria-label="Niveau 5"');
    expect(seen(html).trim()).toBe("5");
    expect(renderToStaticMarkup(createElement(SheetLevel, { lang: "en", level: 5 }))).toContain(
      'aria-label="Level 5"',
    );
  });

  it("le chantier en cours : le marteau, le temps qui reste, l'heure de fin ; pas un mot", () => {
    const html = renderToStaticMarkup(
      createElement(BuildingNote, {
        state: player({ construction: building, boosts: 0 }),
        lang: "fr",
        building,
        onOrder: () => undefined,
      }),
    );
    expect(html).toContain('data-icon="build"');
    expect(html).toContain('data-icon="time"');
    expect(html).toContain('data-icon="clock"');
    expect(html).toContain('aria-label="Chantier en cours, encore 24 min"');
    expect(html).toMatch(/aria-label="Fin vers \d\d:\d\d"/);
    const text = seen(html.replace(/<button[\s\S]*<\/button>/, ""));
    expect(text).not.toMatch(/[A-Za-zÀ-ÿ]{4,}/);
    expect(html).not.toContain("boost-construction");
  });

  it("l'accélérateur : son verbe, puis l'icône et le nombre en réserve, dits ensemble", () => {
    const html = renderToStaticMarkup(
      createElement(BuildingNote, {
        state: player({ construction: building, boosts: 3 }),
        lang: "fr",
        building,
        onOrder: () => undefined,
      }),
    );
    expect(html).toMatch(/aria-label="Accélérer de [^"]+, 3 en réserve"/);
    expect(html).toMatch(/data-icon="boost"[\s\S]*<\/svg>3</);
  });

  it("la file : son icône, puis chaque niveau en pilule ; la liste dite à la façon de la langue", () => {
    const fact = queuedHereFact("fr", [5, 6]);
    expect(fact.label).toBe("En file\u00A0: niveau 5 et 6.");
    const html = renderToStaticMarkup(createElement(LineFact, { fact }));
    expect(html).toContain('data-icon="queue"');
    expect(html.match(/class="fact-level"/g)).toHaveLength(2);
    expect(queuedHereFact("en", [5]).label).toMatch(/5/);
  });

  it("le prix : chaque ressource dit son nom et son chiffre ; la durée derrière le chronomètre", () => {
    const html = renderToStaticMarkup(
      createElement(CostLine, {
        state: player(),
        cost: { sugar: 1200 * MICRO, bricks: 300 * MICRO, proteins: 0 },
        lang: "fr",
        durationMs: 2 * MINUTE,
        paidOnly: true,
      }),
    );
    expect(html).toMatch(/aria-label="ATP\s:\s1\s200"/u);
    expect(html).toMatch(/aria-label="Lipides\s:\s300"/u);
    expect(html).toMatch(/aria-label="Durée\s:\s2 min"/u);
    expect(html).toContain('data-icon="time"');
  });
});

describe("le « ? » de la fiche", () => {
  it("nomme le niveau, le chantier, l'accélérateur et le prix, une fois chacun", () => {
    const state = player({ construction: building, boosts: 2 });
    const ids = sheetLegend(state, "mitochondrion", "fr", {
      level: true,
      offer: true,
      capped: false,
    }).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["build", "time", "clock", "boost", "sugar", "level"]) {
      expect(ids).toContain(id);
    }
    expect(ids).not.toContain("queue");
  });

  it("et aucune autre : sans chantier ni bouton, rien que le niveau", () => {
    const ids = sheetLegend(player(), "mitochondrion", "fr", {
      level: true,
      offer: false,
      capped: false,
    }).map((entry) => entry.id);
    expect(ids).toEqual(["level"]);
  });

  it("rien à nommer, pas de « ? » ; au Centrosome bâti, un seul « ? », celui de son aide", () => {
    const none = { level: false, offer: false, capped: false };
    expect(sheetHasLegend(player(), "vacuole", none)).toBe(false);
    expect(sheetHasLegend(player(), "vacuole", { ...none, offer: true })).toBe(true);
    expect(sheetHasLegend(player(), "vacuole", { ...none, offer: true, capped: true })).toBe(false);
    const bare = renderToStaticMarkup(
      createElement(SheetLegend, { state: player(), id: "vacuole", lang: "fr", shown: none }),
    );
    expect(bare).toBe("");
    const nursery = player({ organelles: { ...player().organelles, nursery: 2 } });
    const full = renderToStaticMarkup(
      createElement(SheetLegend, {
        state: nursery,
        id: "nursery",
        lang: "fr",
        shown: { level: true, offer: true, capped: false },
      }),
    );
    expect(full).toBe("");
    // L'unique « ? » du Centrosome nomme aussi la partie organite : niveau, chantier, file, prix.
    const busy: PlayerState = {
      ...nursery,
      construction: { organelle: "nursery", toLevel: 3, endsAt: NOW + 24 * MINUTE, helped: false },
      boosts: 2,
    };
    const help = renderToStaticMarkup(
      createElement(CentrosomeHelp, {
        state: busy,
        lang: "fr",
        id: "centro-help",
        open: true,
        picked: null,
        hasOld: false,
      }),
    );
    for (const id of ["level", "build", "time", "clock", "boost"]) {
      expect(help).toContain(`data-testid="centro-help-sheet-${id}"`);
    }
    // Le signe de l'ATP est déjà nommé par l'aide de l'armée (le prix d'une cellule fille).
    expect(help).not.toContain('data-testid="centro-help-sheet-sugar"');
  });

  it("fermé, il n'est qu'un bouton icône qui dit son nom", () => {
    const html = renderToStaticMarkup(
      createElement(SheetLegend, {
        state: player(),
        id: "mitochondrion",
        lang: "fr",
        shown: { level: true, offer: true, capped: false },
      }),
    );
    expect(html).toContain('aria-label="Ce que veulent dire les icônes"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-testid="legend"');
  });
});
