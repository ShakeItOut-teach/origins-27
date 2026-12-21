import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { GENE_FAMILIES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SLIDE_TIP_KEY } from "../game/slideLook";
import { CellStage } from "./CellStage";
import { MomentNotes } from "./MomentNotes";
import type { Moments } from "./MomentNotes";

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
const GENES = Object.fromEntries(GENE_FAMILIES.map((family) => [family, 0])) as Record<
  (typeof GENE_FAMILIES)[number],
  number
>;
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
    // Le « ? » se charge à la demande (SlideParts) : CellStageLegend.test le voit rangé dans la ligne.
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
    const state = player(4);
    const moments: Moments = {
      doneNote: { kind: "rank", rank: 2 },
      starved: 3,
      contestRank: 1,
      landed: 2,
      enlisted: { banner: "aby", auto: false },
      beastNote: { repelled: false, sugar: 1, bricks: 1, proteins: 1, troopsLost: 1 },
      tamed: true,
      huntNote: { won: true, gained: 1, losses: 0 },
      loss: { resource: "sugar", amount: 1 },
    };
    const close = Object.fromEntries(Object.keys(moments).map((key) => [key, noop])) as Record<
      keyof Moments,
      () => void
    >;
    const html = renderToStaticMarkup(
      createElement(MomentNotes, {
        lang: "fr",
        state: { ...state, companion: { species: 0, genes: GENES } },
        moments,
        close,
      }),
    );
    // Un seul conteneur, qui s'ouvre au début et se ferme à la fin : chaque note est dedans.
    expect(html.startsWith('<div class="notes">')).toBe(true);
    expect(html.endsWith("</div>")).toBe(true);
    for (const id of [
      "rank-note",
      "starve-note",
      "contest-note",
      "apex-note",
      "alliance-note",
      "leviathan-note",
      "companion-note",
      "hunt-note",
      "loss",
    ]) {
      expect(html).toContain(`data-testid="${id}"`);
    }
  });
});

/** Un appareil en mémoire, avec ce qu'il a déjà gardé. */
function device(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => items.delete(key),
  };
}

describe("la phrase de l'appui long (propriétaire, 21/12/2026, ADR 0152)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("elle se montre sur la lame, dans son en-tête, tant qu'aucun appui long n'a servi", () => {
    vi.stubGlobal("window", { localStorage: device() });
    const markup = stage(player(4));
    // Dans l'en-tête de la lame, posée dessus : rien sous la lame.
    expect(markup).toMatch(
      /<header class="slide-head">[\s\S]*<p class="slide-tip" data-testid="slide-tip">Gardez le doigt/,
    );
    expect(markup).not.toContain("cell-tip");
  });

  it("après un seul appui long, sur un organite ou sur le noyau, elle ne revient plus", () => {
    for (const done of [
      { lift: true, menu: false },
      { lift: false, menu: true },
    ]) {
      vi.stubGlobal("window", { localStorage: device({ [SLIDE_TIP_KEY]: JSON.stringify(done) }) });
      expect(stage(player(4))).not.toContain("slide-tip");
    }
  });

  it("elle flotte sur l'en-tête : la lame ne change pas de taille quand elle part", () => {
    const tip = rule(file("./Slide.css"), ".slide-tip");
    expect(tip).toMatch(/position:\s*absolute;/);
    expect(tip).toMatch(/box-shadow:\s*var\(--float\);/);
    // La place de la lame ne compte plus la phrase.
    expect(file("./CellStage.css")).not.toMatch(/\.cell-tip/);
  });
});
