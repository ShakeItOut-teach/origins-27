import { HERO_IDS, OUTLINE_IDS } from "@o27/data";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import * as shapes from "../cell/portraitShape";
import { Portrait } from "./Portrait";

vi.mock("../cell/portraitShape", { spy: true });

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
  it("à 40 px seulement, la forme se calcule en petit", () => {
    const drawn = vi.mocked(shapes.portraitShape).mockClear();
    for (const size of ["icon", "case", "big"] as const) html({ size });
    expect(drawn.mock.calls.map(([, , small]) => small)).toEqual([true, false, false]);
  });

  it("à 40 px et dans une case, la petite tête suffit", () => {
    expect(image(html({ figure: "tyrannosaur", size: "icon" }))).toContain("/petit/");
    expect(image(html({ figure: "tyrannosaur", size: "big" }))).not.toContain("/petit/");
  });

  it("un héros pas trouvé ne montre que sa silhouette, jamais sa tête", () => {
    for (const figure of HERO_IDS) {
      const locked = html({ figure, size: "case", locked: true });
      expect(image(locked)).toMatch(/^\/heros\/medaillon\//);
      expect(locked).toContain('data-known="false"');
      expect(html({ figure, size: "case" })).not.toContain("data-known");
    }
  });

  it("la cellule n'a pas d'image ; sous une autre figure, ses organites disparaissent", () => {
    const bare = html({ figure: null });
    expect(html()).not.toContain("<image");
    expect(html().length).toBeGreaterThan(bare.length);
    const inWater = html({ figure: "tyrannosaur" }).replace(/<image[^>]*>(<\/image>)?/, "");
    expect(inWater).toBe(bare);
  });

  it("chaque contour a son dessin", () => {
    const drawn = OUTLINE_IDS.map((outline) => html({ outline }));
    expect(new Set(drawn).size).toBe(OUTLINE_IDS.length);
  });

  it("le lecteur d'écran passe le dessin : le bouton qui le porte dit le nom (G-57)", () => {
    expect(html()).toMatch(/^<svg[^>]*aria-hidden="true"/);
  });
});
