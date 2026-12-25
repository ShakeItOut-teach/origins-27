import { FIGURE_IDS, HERO_IDS, OUTLINE_IDS } from "@o27/data";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Portrait } from "./Portrait";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => { existsSync: (path: URL) => boolean };
    };
  }
).process.getBuiltinModule("node:fs");

type Props = ComponentProps<typeof Portrait>;

const BASE: Props = {
  figure: "cell",
  water: "night",
  outline: "membrane",
  hue: 160,
  seed: 4,
  size: "big",
};

const html = (change: Partial<Props> = {}): string =>
  renderToStaticMarkup(createElement(Portrait, { ...BASE, ...change }));

const image = (markup: string): string => /href="([^"]+)"/.exec(markup)?.[1] ?? "";

describe("le dessin du portrait (ADR 0191)", () => {
  it("chaque figure à gagner a sa tête, en grand et en petit, dans le jeu", () => {
    for (const figure of FIGURE_IDS.filter((id) => id !== "cell"))
      for (const size of ["icon", "case", "big"] as const) {
        const path = image(html({ figure, size }));
        expect(path).toContain(figure);
        expect(disk.existsSync(new URL(`../../public${path}`, import.meta.url)), path).toBe(true);
      }
  });

  it("à 40 px et dans une case, la petite tête suffit", () => {
    expect(image(html({ figure: "tyrannosaur", size: "icon" }))).toContain("/petit/");
    expect(image(html({ figure: "tyrannosaur", size: "big" }))).not.toContain("/petit/");
  });

  it("un héros pas trouvé ne montre que sa silhouette, jamais sa tête", () => {
    for (const figure of HERO_IDS) {
      const locked = html({ figure, size: "case", locked: true });
      expect(image(locked)).toMatch(/^\/heros\/medaillon\//);
      expect(locked).toContain("portrait-shadow");
      expect(locked).toContain("portrait is-locked");
    }
  });

  it("la cellule n'a pas d'image ; sous une autre figure, ses organites disparaissent", () => {
    expect(html()).toContain("portrait-nucleus");
    expect(html()).not.toContain("<image");
    expect(html({ figure: "tyrannosaur" })).not.toContain("portrait-nucleus");
  });

  it("chaque contour a son dessin", () => {
    const drawn = OUTLINE_IDS.map((outline) => html({ outline }));
    expect(new Set(drawn).size).toBe(OUTLINE_IDS.length);
    expect(html({ outline: "cilia" })).toContain("portrait-cilia");
    expect(html({ outline: "cuirass" })).toContain("portrait-cuirass");
    expect(html({ outline: "ferns" })).toContain("portrait-leaves");
  });

  it("le lecteur d'écran passe le dessin : le bouton qui le porte dit le nom (G-57)", () => {
    expect(html()).toMatch(/^<svg[^>]*aria-hidden="true"/);
  });
});
