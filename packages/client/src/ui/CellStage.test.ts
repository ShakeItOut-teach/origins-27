import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { createElement, useContext } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  SLIDE_LOOK_KEY,
  SLIDE_TIP_KEY,
} from "../game/slideLook";
import { AimedSlot } from "../game/aimedSlot";
import { declared } from "../game/sheetRules";
import { nextStep } from "../game/slideSteps";
import { translate } from "../game/text";
import { CellStage } from "./CellStage";
import { MomentNotes } from "./MomentNotes";
import type { Moments } from "./MomentNotes";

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
      onOrder: () => true,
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

describe("le prochain chantier, pendant le guide (ADR 0283)", () => {
  const rich = (): PlayerState => {
    const one = player(4);
    return { ...one, resources: { sugar: 9e11, bricks: 9e11, proteins: 0 } };
  };
  const Hint = () => useContext(AimedSlot);
  const hinted = (guide?: { on: boolean; builds: OrganelleId | null }): string => {
    const html = renderToStaticMarkup(
      createElement(CellStage, {
        state: rich(),
        lang: "fr",
        shown: true,
        ...(guide === undefined ? {} : { guide }),
        onPick: noop,
        onOpen: noop,
        onOrder: () => true,
        children: createElement("b", null, createElement(Hint)),
      }),
    );
    return /<b>([a-z]*)<\/b>/.exec(html)?.[1] ?? "?";
  };

  it("aucun organite ne porte le contour orange, sauf celui que l'étape demande", () => {
    const aimed = nextStep(rich())?.id ?? null;
    expect(aimed).not.toBeNull();
    expect(hinted()).toBe(aimed);
    expect(hinted({ on: true, builds: null })).toBe("");
    expect(hinted({ on: true, builds: aimed })).toBe(aimed);
  });
});

describe("la page de la Cellule tient dans l'écran, à tout palier (ADR 0149)", () => {
  it("la page de la Cellule a la hauteur de l'écran, sans couper ce qui dépasse", () => {
    const sheet = file("./CellStage.css");
    const page = declared(sheet, ".page:has(> .cell-stage:not(.is-away))", "height");
    expect(page).toBe("100dvh");
    // Tout tient : rien n'est caché pour faire croire que ça tient.
    expect(sheet).not.toMatch(/overflow(-y)?:\s*(hidden|clip)/);
  });

  it("l'eau va d'un bord à l'autre, sur la lame comme sur le tableau (ADR 0179)", () => {
    const water = (name: string): string | null =>
      declared(file("./CellStage.css"), ".cell-stage:not(.is-away)::before", name);
    expect(water("position")).toBe("absolute");
    expect(water("inset")).toBe("0 calc(-1 * var(--page-side, 0px))");
    expect(water("background")).toContain("var(--slide-water)");
    expect(water("pointer-events")).toBe("none");
    expect(declared(file("./CellStage.css"), ".cell-stage", "width")).toBe("100%");
  });

  it("le fond choisi teinte l'eau de la même façon sur la lame et derrière le tableau (ADR 0179)", () => {
    for (const view of ["world", "table"]) {
      vi.stubGlobal("window", {
        localStorage: device({
          [CELL_VIEW_KEY]: view,
          [SLIDE_LOOK_KEY]: JSON.stringify({ ...SLIDE_LOOK_DEFAULT, stain: "gram" }),
        }),
      });
      const [own = ""] = /^<div[^>]*>/.exec(stage(player(9))) ?? [];
      expect(own, view).toContain('data-testid="cell-stage"');
      expect(own, view).toContain("--slide-stain:var(--slide-gram)");
    }
    vi.unstubAllGlobals();
    const sheet = file("./CellStage.css");
    const water = (name: string): string | null =>
      declared(sheet, ".cell-stage:not(.is-away)::before", name);
    expect(water("background")).toBe("var(--slide-water)");
    expect(water("box-shadow")).toBe("inset 0 0 0 100vmax var(--slide-stain)");
    expect(sheet).not.toContain(".slide:not(.is-away)::before");
  });

  it("la plaque prend toute la place entre son nom et la rangée du bas, sans rester carrée (ADR 0179)", () => {
    const sheet = file("./Slide.css");
    expect(declared(sheet, ".slide", "flex")).toBe("1 1 0");
    expect(declared(sheet, ".slide-field", "flex")).toBe("1 1 0");
    expect(declared(sheet, ".slide-field", "aspect-ratio")).toBeNull();
    expect(declared(sheet, ".slide-field", "container-type")).toBe("size");
    for (const selector of [".slide", ".slide-field"])
      expect(rule(sheet, selector)).not.toMatch(/overflow(-y)?:\s*(hidden|clip)/);
  });

  it("une file qui arrive ou qui part ne change pas la taille de la plaque : la place du dessous est gardée (ADR 0179)", () => {
    const sheet = file("./CellStage.css");
    expect(declared(sheet, ".cell-more", "height")).toBe("var(--touch)");
    expect(declared(sheet, ".cell-more", "flex")).toBe("none");
    expect(declared(sheet, ".cell-foot", "height")).toBe("var(--space-6)");
    expect(declared(sheet, ".cell-foot", "flex")).toBe("none");
    for (const empty of [player(0), player(4)])
      expect(stage(empty)).toContain('data-testid="cell-more"');
  });

  it("sous 660 px de haut, la rangée du bas laisse passer le doigt jusqu'au « ? » (ADR 0179)", () => {
    const [, short = ""] = file("./CellStage.css").split("@media (max-height: 659px)");
    expect(declared(short, ".cell-more", "pointer-events")).toBe("none");
    expect(declared(short, ".cell-more > *", "pointer-events")).toBe("auto");
    expect(declared(short, ".cell-foot > .screen-legend", "pointer-events")).toBe("auto");
  });

  it("la légende ouverte garde une marge de côté, au téléphone comme sur un petit écran (ADR 0179)", () => {
    const [tall = "", short = ""] = file("./CellStage.css").split("@media (max-height: 659px)");
    for (const side of ["left", "right"]) {
      expect(declared(tall, ".cell-foot .legend", side), side).toBe("var(--space-4)");
      expect(declared(short, ".cell-foot .legend", side), side).toBe("0");
    }
    expect(declared(short, ".cell-foot", "width")).toBe("calc(100% - 2 * var(--space-3))");
  });

  it("la page s'assemble dans un seul conteneur ; la légende et son « ? » sur une ligne", () => {
    const markup = stage(player(4));
    expect(markup).toMatch(/^<div[^>]*data-testid="cell-stage">/);
    expect(markup).toMatch(/<div[^>]*data-testid="cell-foot"><p[^>]*data-testid="cell-caption">/);
    // Le « ? » se charge à la demande (SlideParts) : CellStageLegend.test le voit rangé dans la ligne.
  });

  it("ailleurs que sur la Cellule, le conteneur et la lame ne prennent aucune place", () => {
    const markup = stage(player(2), false);
    expect(markup).toMatch(/^<div[^>]*data-testid="cell-stage" data-away="true">/);
    expect(markup).toMatch(/data-away="true"[^>]*data-testid="slide"/);
    expect(markup).not.toContain("cell-foot");
    const sheet = file("./CellStage.css");
    expect(declared(sheet, ".cell-stage.is-away", "display")).toBe("contents");
    expect(declared(file("./Slide.css"), ".slide.is-away", "position")).toBe("fixed");
  });

  it("les notes du moment flottent sur la Cellule au téléphone : elles ne poussent pas la page", () => {
    const sheet = file("./Notes.css");
    const notes = (name: string): string | null =>
      declared(sheet, ".page:has(> .cell-stage:not(.is-away)) .notes", name);
    expect(notes("position")).toBe("fixed");
    // Sous l'en-tête, jamais dessus.
    expect(notes("top")).toBe("calc(var(--counters-room) + var(--space-2))");
    // Bornées au quart de l'écran : elles ne descendent jamais jusqu'au noyau, au milieu de la
    // lame, ni jusqu'à la barre des onglets.
    expect(notes("max-height")).toBe("25dvh");
    // La bulle d'un repère ouverte prend leur place sous l'en-tête : elles descendent alors
    // au-dessus de la barre des onglets, jamais dessus.
    const low = ".page:has(> .cell-stage:not(.is-away)):has(.info-rail-pop) .notes";
    expect(declared(sheet, low, "bottom")).toBe("calc(var(--tabs-room) + var(--space-2))");
  });

  it("chaque note du moment est rangée dans le conteneur des notes", () => {
    const state = player(4);
    const moments: Moments = {
      doneNote: { kind: "rank", rank: 2 },
      starved: 3,
      contest: { rank: 1 },
      landed: 2,
      enlisted: { banner: "aby", auto: false },
      beastNote: { repelled: false, sugar: 1, bricks: 1, proteins: 1, troopsLost: 1 },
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
        state,
        moments,
        close,
      }),
    );
    // Un seul conteneur, qui s'ouvre au début et se ferme à la fin : chaque note est dedans.
    expect(html).toMatch(/^<div[^>]* data-testid="moment-notes">/);
    expect(html.endsWith("</div>")).toBe(true);
    for (const id of [
      "rank-note",
      "starve-note",
      "contest-note",
      "apex-note",
      "alliance-note",
      "leviathan-note",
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
    expect(markup).toMatch(/<header[^>]*>[\s\S]*<p[^>]*data-testid="slide-tip">Gardez le doigt/);
  });

  it("l'astuce n'est pas dans une zone vocale, qui naît vide (F-11, ADR 0164)", () => {
    vi.stubGlobal("window", { localStorage: device() });
    expect(stage(player(4))).toMatch(
      /<div role="status"><\/div><p[^>]*data-testid="slide-tip">Gardez le doigt/,
    );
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
    // Sortie du flux, la phrase ne compte pas dans la place de la lame.
    expect(declared(file("./Slide.css"), ".slide-tip", "position")).toBe("absolute");
    expect(declared(file("./Slide.css"), ".slide-tip", "box-shadow")).toBe("var(--float)");
  });

  it("sous la languette, la phrase tient dans l'en-tête de la lame", () => {
    const css = file("./Slide.css");
    expect(declared(css, ".has-purse .slide-tip", "top")).toBe("var(--space-3)");
    expect(declared(css, ".has-purse .slide-tip", "min-height")).toBe("0");
    for (const lang of ["fr", "en"] as const)
      for (const key of ["slide.tip", "slide.place"] as const)
        expect(translate(lang, key).length, `${lang} ${key}`).toBeLessThanOrEqual(50);
  });

  it("elle ne touche pas les bords de l'écran (ADR 0179)", () => {
    expect(declared(file("./Slide.css"), ".slide-tip", "inset")).toBe("0 var(--space-2) auto");
  });
});
