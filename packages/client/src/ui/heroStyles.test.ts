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
const FILES = [
  "Heroes.css",
  "HeroMedal.css",
  "HeroLists.css",
  "HeroSheet.css",
  "CapsuleOpening.css",
  "Hatch.css",
  "Essence.css",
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

  it("ce flou ne sert que deux fois : le héros inconnu, et la forme derrière des essences", () => {
    const used = FILES.filter((name) => read(`./${name}`).includes(UNKNOWN_BLUR));
    expect(used).toEqual(["Heroes.css", "Essence.css"]);
    const all = FILES.map((name) => read(`./${name}`)).join("\n");
    expect(all.split(UNKNOWN_BLUR)).toHaveLength(3);
  });

  it("derrière des essences, un héros déjà à vous garde ses couleurs, sans netteté", () => {
    const known = /\.is-known \.hero-paper img \{([^}]*)\}/.exec(read("./Essence.css"))?.[1] ?? "";
    expect(known).toContain(UNKNOWN_BLUR);
    expect(known).not.toContain("brightness");
  });

  it("son jeton est un flou fort, qui laisse à peine deviner la forme", () => {
    const px = Number(
      /--hero-unknown-blur:\s*(\d+)px;/.exec(read("../theme/tokens.css"))?.[1] ?? 0,
    );
    expect(px).toBeGreaterThanOrEqual(4);
  });
});
