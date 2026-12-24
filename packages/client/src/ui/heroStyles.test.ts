import { describe, expect, it } from "vitest";
import { PARTIES } from "../game/hatchParty";
import { readSheet, readTokens } from "../game/tokenSheet.fixture";

const FILES = [
  "Heroes.css",
  "HeroMedal.css",
  "HeroLists.css",
  "HeroSheet.css",
  "HeroGrowth.css",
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

describe("la fête d'une étoile, autour du portrait (ADR 0173)", () => {
  const css = readSheet("../ui/HeroGrowth.css");
  const ruleOf = (selector: string): string => {
    const start = css.indexOf(`${selector} {`);
    if (start < 0) throw new Error(`règle absente : ${selector}`);
    return css.slice(start, css.indexOf("}", start));
  };

  it("la couronne d'une étoile reste effacée une fois la fête finie", () => {
    expect(ruleOf(".hero-portrait .hatch-party")).toMatch(/animation: hero-party [^;]*forwards;/);
  });

  it("le portrait revient à l'écran avec la place de sa couronne", () => {
    const margin = /scroll-margin-top: ([^;]+);/.exec(ruleOf(".hero-portrait"))?.[1] ?? "";
    const room = [...margin.matchAll(/var\((--[\w-]+)\)/g)]
      .map(([, name]) => Number.parseFloat(readTokens().value(name ?? "")))
      .reduce((sum, one) => sum + one, 0);
    const crown = Math.max(...PARTIES.star.garlands.map(({ off, size }) => off + size / 2));
    expect(room).toBeGreaterThanOrEqual(crown);
  });
});

describe("le héros pas encore découvert (propriétaire, 20/12/2026)", () => {
  const rule =
    /\.is-unknown \.hero-paper img \{([^}]*)\}/.exec(readSheet("../ui/Heroes.css"))?.[1] ?? "";

  it("est noir et très flouté : on devine à peine sa forme", () => {
    expect(rule).toContain("brightness(0)");
    expect(rule).toContain(UNKNOWN_BLUR);
  });

  it("ce flou ne sert que deux fois : le héros inconnu, et la forme derrière des essences", () => {
    const used = FILES.filter((name) => readSheet(`../ui/${name}`).includes(UNKNOWN_BLUR));
    expect(used).toEqual(["Heroes.css", "Essence.css"]);
    const all = FILES.map((name) => readSheet(`../ui/${name}`)).join("\n");
    expect(all.split(UNKNOWN_BLUR)).toHaveLength(3);
  });

  it("derrière des essences, un héros déjà à vous garde ses couleurs, sans netteté", () => {
    const known =
      /\.is-known \.hero-paper img \{([^}]*)\}/.exec(readSheet("../ui/Essence.css"))?.[1] ?? "";
    expect(known).toContain(UNKNOWN_BLUR);
    expect(known).not.toContain("brightness");
  });

  it("son jeton est un flou fort, qui laisse à peine deviner la forme", () => {
    const px = Number(
      /--hero-unknown-blur:\s*(\d+)px;/.exec(readSheet("../theme/tokens.css"))?.[1] ?? 0,
    );
    expect(px).toBeGreaterThanOrEqual(4);
  });
});
