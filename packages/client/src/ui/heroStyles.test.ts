import { describe, expect, it } from "vitest";

/**
 * Les styles de l'onglet Héros n'allument aucune lumière (G-30) : ni halo, ni lueur, ni ombre
 * portée. La carte retournée garde le cadre de sa rareté, rien derrière elle.
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const FILES = ["Heroes.css", "HeroLists.css", "HeroSheet.css", "CapsuleOpening.css"];
const GLOW = /radial-gradient|mask-image|drop-shadow|blur\(|text-shadow|box-shadow/;

describe("l'onglet Héros sans lumière qui brille (G-30)", () => {
  it.each(FILES)("%s : ni halo, ni lueur, ni ombre", (name) => {
    const css = disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");
    expect(css).not.toMatch(GLOW);
  });
});
