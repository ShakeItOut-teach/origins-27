import { describe, expect, it } from "vitest";
import { readSheet } from "../game/tokenSheet.fixture";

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

describe("les pages des héros sans lumière qui brille (G-30)", () => {
  it.each(FILES)("%s : ni halo, ni lueur, ni ombre", (name) => {
    const css = readSheet(`../ui/${name}`);
    expect(css).not.toMatch(GLOW);
  });
});

describe("le héros pas encore découvert (propriétaire, 20/12/2026)", () => {
  const rule =
    /\.is-unknown \.hero-paper img \{([^}]*)\}/.exec(readSheet("../ui/Heroes.css"))?.[1] ?? "";

  it("est noir et très flouté : on devine à peine sa forme", () => {
    expect(rule).toContain("brightness(0)");
    expect(rule).toContain(UNKNOWN_BLUR);
  });

  it("un héros débloqué est net partout, essences comprises : seul l'inconnu est flouté", () => {
    const filtered = FILES.flatMap((name) =>
      [...readSheet(`../ui/${name}`).matchAll(/([^{}]*)\{[^{}]*\bfilter:/g)].map(([, selector]) =>
        [name, selector?.split("*/").pop()?.trim()].join(" "),
      ),
    );
    expect(filtered).toEqual(["Heroes.css .is-unknown .hero-paper img"]);
  });

  it("son jeton est un flou fort, qui laisse à peine deviner la forme", () => {
    const px = Number(
      /--hero-unknown-blur:\s*(\d+)px;/.exec(readSheet("../theme/tokens.css"))?.[1] ?? 0,
    );
    expect(px).toBeGreaterThanOrEqual(4);
  });
});
