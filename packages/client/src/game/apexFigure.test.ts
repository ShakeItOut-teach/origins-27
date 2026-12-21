import { APEX_LINEAGES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { ARRIVAL_APEX, apexFigureSrc } from "./apexFigure";

/** Les images rangées dans `public/apex/`, telles que Vite les voit. */
const files = Object.keys(import.meta.glob("../../public/apex/*.webp"));

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

/** Les deux pages de présentation, fabriquées par `scripts/make-presentation.cjs`. */
const presentations = ["decouvrir", "discover"].map((page) => ({
  page,
  html: disk.readFileSync(new URL(`../../public/${page}/index.html`, import.meta.url), "utf8"),
}));

describe("apexFigureSrc", () => {
  it("donne à chaque lignée une image qui existe", () => {
    for (const lineage of APEX_LINEAGES) {
      expect(apexFigureSrc(lineage)).toBe(`/apex/${lineage}.webp`);
      expect(files).toContain(`../../public/apex/${lineage}.webp`);
    }
  });

  it("n'a pas d'image en trop", () => {
    expect(files).toHaveLength(APEX_LINEAGES.length);
  });

  it("la page de présentation montre les mêmes APEX que le jeu, en français et en anglais", () => {
    for (const { page, html } of presentations) {
      for (const lineage of APEX_LINEAGES) {
        expect(html, page).toContain(`src="${apexFigureSrc(lineage)}"`);
        expect(html, page).not.toContain(`/planches/${lineage}.svg`);
      }
    }
  });
});

describe("l'APEX de l'arrivée", () => {
  it("sert au téléphone sa copie de 640 px, qui existe ; la figure entière au grand écran", () => {
    const small = Object.keys(import.meta.glob("../../public/apex/640/*.webp"));
    expect(small).toContain("../../public/apex/640/tyrannosaur.webp");
    expect(ARRIVAL_APEX.srcSet).toContain("/apex/640/tyrannosaur.webp 640w");
    expect(ARRIVAL_APEX.srcSet).toContain(`${ARRIVAL_APEX.src} 1200w`);
  });
});
