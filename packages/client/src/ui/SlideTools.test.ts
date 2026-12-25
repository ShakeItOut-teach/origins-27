import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { declared, spaced } from "../game/sheetRules";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import type { SlidePanel } from "../game/nucleusMenu";
import type { Movable } from "../game/slidePlace";
import { readTokens } from "../game/tokenSheet.fixture";
import { PigmentPicker } from "./PigmentPicker";
import { SlideTools as SlideToolsOnDemand } from "./SlideParts";
import { SlideTools } from "./SlideTools";

const TOKENS = readTokens();
const noop = (): void => undefined;
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");
/** La marge du bas d'une règle, qu'elle soit écrite seule ou dans la forme abrégée. */
const paddingBottom = (css: string, selector: string): string | null => {
  const alone = declared(css, selector, "padding-bottom");
  if (alone !== null) return alone;
  const short = spaced(declared(css, selector, "padding") ?? "");
  return short[short.length >= 3 ? 2 : 0] ?? null;
};

const render = (panel: SlidePanel, picked: Movable | null = null): string =>
  renderToStaticMarkup(
    createElement(SlideTools, {
      lang: "fr",
      look: SLIDE_LOOK_DEFAULT,
      panel,
      picked,
      onLook: noop,
      onClose: noop,
      Picker: PigmentPicker,
    }),
  );

/** Les réglages ouverts depuis le menu du noyau (ADR 0150) : la bonne phrase, la croix qui ferme. */
describe("les réglages de la lame", () => {
  it("le fond : sa phrase et la croix", () => {
    const html = render("stain");
    expect(html).toContain("Le fond de la lame");
    expect(html).not.toContain("Touchez un organite");
    expect(html).toContain('aria-label="Fermer"');
  });

  it("les couleurs : la phrase qui dit de toucher un organite, et la croix", () => {
    const html = render("colors");
    expect(html).toContain("Touchez un organite pour changer sa couleur.");
    expect(html).not.toContain("Le fond de la lame");
    expect(html).toContain('aria-label="Fermer"');
  });

  /*
   * Le propriétaire, le 22/12/2026, à « Je fais corriger le panneau des réglages pour qu'il s'ouvre
   * par-dessus le bas de l'écran, et vérifier le nom de l'organite ? » : « Oi » (ADR 0152,
   * décision 16). Le panneau ne pousse plus la lame : il s'ouvre en fiche, par-dessus le bas de
   * l'écran, et passe par le seul dialogue du jeu (F-12).
   */
  it("s'ouvre en fiche par-dessus le bas de l'écran, par le seul dialogue du jeu (F-12)", () => {
    for (const panel of ["stain", "colors"] as const) {
      const html = render(panel);
      expect(html, panel).toMatch(/^<div class="veil veil-bottom slide-tools-veil">/);
      expect(html, panel).toMatch(
        /<div class="dialog sheet slide-tools" role="dialog"[^>]*aria-labelledby="([^"]+)"[^>]*data-testid="slide-tools">/,
      );
      // Le titre de la fiche : sa phrase.
      const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1] ?? "";
      expect(html, panel).toContain(`id="${id}"`);
    }
  });

  it("le fond se choisit dans la fiche seule ; les couleurs, en touchant la lame, qui reste libre", () => {
    const stain = render("stain");
    expect(stain).toContain('aria-modal="true"');
    expect(stain).toContain('data-testid="dialog-backdrop"');
    // Pour une couleur, on touche un organite sur la lame : rien ne la couvre, et Tab y passe.
    const colors = render("colors");
    expect(colors).not.toContain("aria-modal");
    expect(colors).not.toContain("dialog-backdrop");
  });

  it("les couleurs, un organite choisi : son nom en titre, « D'origine », la croix, puis les six pastilles", () => {
    const html = render("colors", "ribosome");
    expect(html).not.toContain("Touchez un organite");
    expect(html.replace(/<[^>]*>/g, "|").replace(/\|+/g, "|")).toBe(
      "|La couleur de Réticulum lisse|D’origine|",
    );
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(html).toContain(`role="group" aria-labelledby="${id}"`);
    expect(html.match(/data-testid="pigment-/g)).toHaveLength(6);
  });

  it("la fiche des couleurs tient dans la place gardée sous la plaque : l'organite du bas reste à voir et à toucher (ADR 0152, décision 16)", () => {
    const px = (value: string | null | undefined): number => {
      const token = /var\((--[\w-]+)\)/.exec(value ?? "")?.[1];
      const found = token === undefined ? (value ?? "") : TOKENS.value(token);
      return Number.parseFloat(found);
    };
    const tools = sheet("SlideTools.css");
    const stage = sheet("CellStage.css");
    const pigments = sheet("PigmentPicker.css");
    const [, low = ""] = stage.split("@media (max-height: 659px)");
    const [, thin = ""] = stage.split("@media (max-width: 359px) {");
    const [, slim = ""] = stage.split("@media (max-width: 359px) and (min-height: 660px) {");
    const kept = (height: string | null, bottom: string | null): number =>
      px(declared(stage, ".cell-foot", "height")) +
      2 * px(declared(stage, ".cell-foot", "margin-block")) +
      px(height) +
      px(bottom);
    const wide = declared(stage, ".cell-more", "margin-bottom");
    const own = spaced(declared(tools, ".sheet.slide-tools", "padding") ?? "");
    const fiche =
      1 +
      px(own[0]) +
      px(declared(sheet("GlyphClose.css"), ".glyph-close", "height")) +
      px(declared(tools, ".sheet.slide-tools", "gap")) +
      px(declared(pigments, ".pigments-dot", "height")) +
      2 * px(declared(pigments, ".pigments-row", "padding")) +
      px(own[2] ?? own[0]);
    const room = {
      large: kept(declared(stage, ".cell-more", "height"), wide),
      "moins de 360 px de large": kept(
        declared(thin, ".cell-more", "height"),
        declared(slim, ".cell-more", "margin-bottom") ?? wide,
      ),
    };
    for (const [screen, below] of Object.entries(room)) {
      expect(below, screen).toBe(108);
      expect(fiche, screen).toBeLessThanOrEqual(below);
    }
    expect(declared(low, ".cell-more", "margin-block")).toBe("var(--space-2)");
    expect(thin.split("}")[0]).not.toContain("margin");
    expect(declared(tools, ".slide-tools-head .link-button", "min-height")).toBe("44px");
    expect(declared(tools, ".slide-tools .pigments-dot", "display")).toBe("block");
  });

  it("à 320 px de large, les six pastilles et la croix tiennent dans la fiche", () => {
    const [, narrow = ""] = sheet("SlideTools.css").split("@media (max-width: 359px)");
    expect(declared(narrow, ".slide-tools .pigments-row", "gap")).toBe("var(--space-1)");
    expect(declared(narrow, ".slide-tools .pigments-row", "padding-inline")).toBe("0");
    const row = 6 * 44 + 5 * TOKENS.seconds("--space-1");
    expect(row).toBeLessThanOrEqual(320 - 2 - 2 * TOKENS.seconds("--space-4"));
  });

  it("le voile ne cache ni ne pousse la lame : transparent, au-dessus des onglets, à la couche des fiches (F-08, ADR 0149)", () => {
    const css = sheet("SlideTools.css");
    const veil = ".veil.slide-tools-veil";
    expect(declared(css, veil, "background")).toBe("none");
    expect(declared(css, veil, "pointer-events")).toBe("none");
    expect(paddingBottom(css, veil)).toBe("var(--tabs-room, 0px)");
    expect(declared(css, ".slide-tools-veil > *", "pointer-events")).toBe("auto");
    // La couche des autres fiches, celle du voile : un seul jeton (F-08).
    const own = declared(css, veil, "z-index");
    const layer = own ?? declared(sheet("../theme/app.css"), ".veil", "z-index");
    expect(layer).toBe("var(--layer-veil)");
  });

  it("chargée à la demande, c'est une fiche : son attente n'a rien de visible, une marque seulement (ADR 0152, décision 16)", () => {
    const waiting = renderToStaticMarkup(
      createElement(SlideToolsOnDemand, {
        lang: "fr",
        look: SLIDE_LOOK_DEFAULT,
        panel: "colors",
        picked: null,
        onLook: noop,
        onClose: noop,
        Picker: PigmentPicker,
      }),
    );
    expect(waiting).toMatch(/^<span[^>]*><\/span>$/);
    expect(waiting).toContain('hidden=""');
    expect(waiting).toContain("data-sheet-wait");
  });
});
