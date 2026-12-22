import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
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
/** Le bloc d'une règle de la feuille, par son sélecteur exact. */
const block = (css: string, selector: string): string =>
  new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`).exec(
    css,
  )?.[1] ?? "";
/** La valeur d'une propriété dans un bloc, lue par son nom ; `null` si le bloc ne la pose pas. */
const property = (rules: string, name: string): string | null =>
  new RegExp(`(?:^|[\\s;])${name}:\\s*([^;]+);`).exec(rules)?.[1]?.trim() ?? null;
/** Les valeurs d'une forme abrégée, séparées hors des parenthèses. */
const values = (text: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0 && /\s/.test(char)) {
      if (current !== "") parts.push(current);
      current = "";
    } else current += char;
  }
  if (current !== "") parts.push(current);
  return parts;
};
/** La marge du bas d'un bloc, qu'elle soit écrite seule ou dans la forme abrégée. */
const paddingBottom = (rules: string): string | null => {
  const alone = property(rules, "padding-bottom");
  if (alone !== null) return alone;
  const short = values(property(rules, "padding") ?? "");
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
    const veil = block(css, ".veil.slide-tools-veil");
    expect(property(veil, "background")).toBe("none");
    expect(property(veil, "pointer-events")).toBe("none");
    expect(paddingBottom(veil)).toBe("var(--tabs-room, 0px)");
    expect(property(block(css, ".slide-tools-veil > *"), "pointer-events")).toBe("auto");
    // La couche des autres fiches, celle du voile : un seul jeton (F-08).
    const own = property(veil, "z-index");
    const layer = own ?? property(block(sheet("../theme/app.css"), ".veil"), "z-index");
    expect(layer).toBe("var(--layer-veil)");
  });

  it("chargée à la demande, c'est une fiche : son attente n'ajoute rien sous la lame (ADR 0152, décision 16)", () => {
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
    expect(waiting).toBe("");
  });
});
