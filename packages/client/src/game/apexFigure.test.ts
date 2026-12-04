import { APEX_LINEAGES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { apexFigureSrc } from "./apexFigure";

/** Les images rangées dans `public/apex/`, telles que Vite les voit. */
const files = Object.keys(import.meta.glob("../../public/apex/*.webp"));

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
});
