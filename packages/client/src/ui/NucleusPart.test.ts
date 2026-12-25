import { describe, expect, it } from "vitest";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const read = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");

describe("la fiche du Noyau sur un petit téléphone", () => {
  it("à 320 px, les six teintes tiennent dans la fiche du Noyau", () => {
    expect(read("./NucleusPart.css")).toMatch(
      /\.nucleus-pigment \.pigments-row \{\s*margin-inline: calc\(-1 \* var\(--space-5\)\);/,
    );
    expect(read("./PigmentPicker.css")).toMatch(/\.pigments-dot \{\s*width: 44px;/);
  });
});
