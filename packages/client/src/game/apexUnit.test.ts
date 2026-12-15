import { APEX_LINEAGES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { UNIT_ICON_SIDE, apexUnitSrc, unitDelay } from "./apexUnit";

/** Les fichiers tels qu'ils sont écrits (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL) => Uint8Array;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const publicFile = (src: string): Uint8Array =>
  disk.readFileSync(new URL(`../../public${src}`, import.meta.url));
const text = (bytes: Uint8Array, from: number, to: number): string =>
  String.fromCharCode(...bytes.slice(from, to));
const uint24 = (bytes: Uint8Array, at: number): number =>
  (bytes[at] ?? 0) + (bytes[at + 1] ?? 0) * 256 + (bytes[at + 2] ?? 0) * 65_536;

describe("l'APEX en unité : une vignette légère de sa gravure (ADR 0116)", () => {
  it("chaque lignée a sa vignette, un WebP carré de 64 px", () => {
    for (const lineage of APEX_LINEAGES) {
      expect(apexUnitSrc(lineage)).toBe(`/apex/icon/${lineage}.webp`);
      const bytes = publicFile(apexUnitSrc(lineage));
      expect(text(bytes, 0, 4)).toBe("RIFF");
      expect(text(bytes, 8, 12)).toBe("WEBP");
      // VP8X : l'image garde sa transparence ; largeur et hauteur moins un, sur trois octets.
      expect(text(bytes, 12, 16)).toBe("VP8X");
      expect(uint24(bytes, 24) + 1).toBe(UNIT_ICON_SIDE);
      expect(uint24(bytes, 27) + 1).toBe(UNIT_ICON_SIDE);
    }
  });

  it("une vignette pèse moins de 4 Ko : une liste de vingt APEX tient sous 80 Ko", () => {
    for (const lineage of APEX_LINEAGES) {
      expect(publicFile(apexUnitSrc(lineage)).length).toBeLessThan(4 * 1024);
    }
  });

  it("deux lignées voisines ne bougent pas ensemble, sans hasard", () => {
    const delays = APEX_LINEAGES.map(unitDelay);
    expect(new Set(delays).size).toBe(APEX_LINEAGES.length);
    expect(unitDelay("brachiosaur")).toBe(unitDelay("brachiosaur"));
  });
});
