import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellStage } from "./CellStage";

/**
 * La page de la Cellule ne défile jamais (ADR 0149). Le propriétaire, le 20/12/2026 : « pas de
 * défilement possible lorsque l'on est sur la page principale (noyau). » Le vrai contrôle se fait
 * dans un navigateur (`scripts/essais/cellule-fixe.cjs` : six tailles d'écran, trois paliers, une
 * note montrée) ; ce test garde, à chaque `pnpm check`, ce qui le rend possible : la page à la
 * hauteur de l'écran, la lame qui prend la place qui reste en restant carrée, les notes qui
 * flottent au lieu de pousser, et rien de coupé par un `overflow: hidden`.
 */
const NOW = Date.UTC(2026, 11, 20, 9, 0);
const player = (tier: number): PlayerState => ({
  ...createPlayer(3, NOW - 86_400_000, NOW),
  tier,
});
const noop = (): void => undefined;
const stage = (state: PlayerState, shown = true): string =>
  renderToStaticMarkup(
    createElement(CellStage, {
      state,
      lang: "fr",
      shown,
      onPick: noop,
      onOpen: noop,
      onUnqueue: noop,
      children: createElement("section", { className: "lens lens-cell" }),
    }),
  );

/** Les fichiers tels qu'ils sont écrits (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const file = (name: string): string =>
  disk.readFileSync(new URL(name, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Le corps de la règle dont le sélecteur est exactement `selector`, dans une feuille. */
function rule(text: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^}]*)\\}`).exec(text)?.[1] ?? "";
}

describe("la page de la Cellule tient dans l'écran, à tout palier (ADR 0149)", () => {
  it("la page de la Cellule a la hauteur de l'écran, sans couper ce qui dépasse", () => {
    const sheet = file("./CellStage.css");
    const page = rule(sheet, ".page:has(> .cell-stage:not(.is-away))");
    expect(page).toMatch(/height:\s*100dvh;/);
    // Tout tient : rien n'est caché pour faire croire que ça tient.
    expect(sheet).not.toMatch(/overflow(-y)?:\s*(hidden|clip)/);
  });

  it("la lame prend la place qui reste : le plus petit de la largeur et de la hauteur, carrée", () => {
    const sheet = file("./Slide.css");
    expect(rule(sheet, ".slide-room.is-here")).toMatch(/container-type:\s*size;/);
    expect(rule(sheet, ".slide-room.is-here .slide")).toMatch(
      /width:\s*min\(100cqw,\s*100cqh - var\(--slide-top\)\);/,
    );
    expect(rule(sheet, ".slide-field")).toMatch(/aspect-ratio:\s*1;/);
    // Plus de largeur écrite en dur pour la lame, et rien de coupé autour d'elle.
    expect(rule(sheet, ".slide")).not.toMatch(/\d+px\)/);
    for (const selector of [
      ".slide",
      ".slide-room.is-here",
      ".slide-room.is-here .slide",
      ".slide-field",
    ]) {
      expect(rule(sheet, selector)).not.toMatch(/overflow(-y)?:\s*(hidden|clip)/);
    }
  });

  it("la page s'assemble dans un seul conteneur ; la légende et son « ? » sur une ligne", () => {
    const markup = stage(player(4));
    expect(markup.startsWith('<div class="cell-stage">')).toBe(true);
    expect(markup).toContain(
      '<div class="cell-foot"><p class="lens-caption" data-testid="cell-caption">',
    );
    // Le « ? » se charge à la demande (SlideParts) : il est rangé dans la même ligne.
    const source = disk.readFileSync(new URL("./CellStage.tsx", import.meta.url), "utf8");
    const foot = source.slice(
      source.indexOf('className="cell-foot"'),
      source.indexOf('className="cell-more"'),
    );
    expect(foot).toContain("<CellLegend");
    expect(markup).toContain('class="slide-room is-here"');
  });

  it("ailleurs que sur la Cellule, le conteneur et la lame ne prennent aucune place", () => {
    const markup = stage(player(2), false);
    expect(markup.startsWith('<div class="cell-stage is-away">')).toBe(true);
    expect(markup).toContain('class="slide-room"');
    expect(markup).not.toContain("cell-foot");
    const sheet = file("./CellStage.css");
    expect(rule(sheet, ".cell-stage.is-away")).toMatch(/display:\s*contents;/);
    expect(rule(file("./Slide.css"), ".slide-room")).toMatch(/display:\s*contents;/);
  });

  it("les notes du moment flottent sur la Cellule au téléphone : elles ne poussent pas la page", () => {
    const sheet = file("./Notes.css");
    const notes = rule(sheet, ".page:has(> .cell-stage:not(.is-away)) .notes");
    expect(notes).toMatch(/position:\s*fixed;/);
    // Sous l'en-tête, jamais dessus.
    expect(notes).toMatch(/top:\s*calc\(var\(--counters-room\) \+ var\(--space-2\)\);/);
    // Bornées au quart de l'écran : elles ne descendent jamais jusqu'au noyau, au milieu de la
    // lame, ni jusqu'à la barre des onglets.
    expect(notes).toMatch(/max-height:\s*25dvh;/);
    // La bulle d'un repère ouverte prend leur place sous l'en-tête : elles descendent alors
    // au-dessus de la barre des onglets, jamais dessus.
    const low = rule(sheet, ".page:has(> .cell-stage:not(.is-away)):has(.info-rail-pop) .notes");
    expect(low).toMatch(/bottom:\s*calc\(var\(--tabs-room\) \+ var\(--space-2\)\);/);
  });

  it("chaque note du moment est rangée dans le conteneur des notes", () => {
    const app = disk.readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
    const start = app.indexOf('<div className="notes">');
    const end = app.indexOf("{/* Fin des notes du moment. */}");
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const inside = app.slice(start, end);
    for (const note of [
      "<DoneNote",
      "starve-note",
      "contest-note",
      "<ApexNote",
      "alliance-note",
      "leviathan-note",
      "companion-note",
      "hunt-note",
      "<LossNote",
    ]) {
      expect(inside).toContain(note);
    }
    // Ailleurs dans la page, aucune note ne reste dans le fil.
    const outside = app.slice(0, start) + app.slice(end);
    expect(outside).not.toMatch(/className=\{?[`"]loss/);
  });
});
