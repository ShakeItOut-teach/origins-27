import { describe, expect, it } from "vitest";

/**
 * Les styles de l'onglet Héros n'allument aucune lumière (G-30) : ni halo, ni lueur, ni ombre
 * portée. La carte retournée garde le cadre de sa rareté, rien derrière elle. Le seul flou permis
 * est celui du héros pas encore découvert, par son jeton (--hero-unknown-blur, theme/tokens.css).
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
const FILES = [
  "Heroes.css",
  "HeroMedal.css",
  "HeroLists.css",
  "HeroSheet.css",
  "CapsuleOpening.css",
];
const GLOW =
  /radial-gradient|mask-image|drop-shadow|blur\((?!var\(--hero-unknown-blur\))|text-shadow|box-shadow/;
const UNKNOWN_BLUR = "blur(var(--hero-unknown-blur))";

describe("l'onglet Héros sans lumière qui brille (G-30)", () => {
  it.each(FILES)("%s : ni halo, ni lueur, ni ombre", (name) => {
    const css = disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");
    expect(css).not.toMatch(GLOW);
  });
});

describe("le héros pas encore découvert (propriétaire, 20/12/2026)", () => {
  const read = (name: string) => disk.readFileSync(new URL(name, import.meta.url), "utf8");
  const rule = /\.is-unknown \.hero-paper img \{([^}]*)\}/.exec(read("./Heroes.css"))?.[1] ?? "";

  it("est noir et très flouté : on devine à peine sa forme", () => {
    expect(rule).toContain("brightness(0)");
    expect(rule).toContain(UNKNOWN_BLUR);
  });

  it("ce flou est le seul de l'onglet Héros", () => {
    const all = FILES.map((name) => read(`./${name}`)).join("\n");
    expect(all.split(UNKNOWN_BLUR)).toHaveLength(2);
  });

  it("son jeton est un flou fort, qui laisse à peine deviner la forme", () => {
    const px = Number(
      /--hero-unknown-blur:\s*(\d+)px;/.exec(read("../theme/tokens.css"))?.[1] ?? 0,
    );
    expect(px).toBeGreaterThanOrEqual(4);
  });
});
