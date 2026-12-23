import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { declared, spaced } from "../game/sheetRules";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import type { SlidePanel } from "../game/nucleusMenu";
import { PigmentPicker } from "./PigmentPicker";
import { SlideTools as SlideToolsOnDemand } from "./SlideParts";
import { SlideTools } from "./SlideTools";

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

const render = (panel: SlidePanel): string =>
  renderToStaticMarkup(
    createElement(SlideTools, {
      lang: "fr",
      look: SLIDE_LOOK_DEFAULT,
      panel,
      picked: null,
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
