import { describe, expect, it } from "vitest";
import { PARTIES } from "../game/hatchParty";
import { readSheet, readTokens, sheetPaths } from "../game/tokenSheet.fixture";

const FILES = [
  "Heroes.css",
  "HeroCaps.css",
  "HeroMedal.css",
  "HeroLists.css",
  "HeroSheet.css",
  "HeroGrowth.css",
  "HeroPurse.css",
  "HeroStrip.css",
  "HeroPurseSheets.css",
  "CapsuleOpening.css",
  "StageHead.css",
  "CapsuleSummary.css",
  "ChestSummary.css",
  "Hatch.css",
  "Essence.css",
];
const GLOW =
  /radial-gradient|mask-image|drop-shadow|blur\((?!var\(--hero-unknown-blur\))|text-shadow|box-shadow/;
const UNKNOWN_BLUR = "blur(var(--hero-unknown-blur))";
const UNKNOWN = '.essence-reveal[data-known="false"] .hero-paper img, .is-unknown .hero-paper img';
const IN_PORTRAIT = '.portrait image[data-known="false"]';

function selectorsOf(css: string, declared: string): string[] {
  return [...css.matchAll(new RegExp(`([^{}]*)\\{[^{}]*${declared}`, "g"))].map(([, selector]) =>
    (selector?.split("*/").pop() ?? "").trim().replace(/\s+/g, " "),
  );
}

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

  it("un héros débloqué est net partout, essences comprises : seul l'inconnu est flouté", () => {
    const filtered = FILES.flatMap((name) => selectorsOf(readSheet(`../ui/${name}`), "\\bfilter:"));
    expect(filtered).toEqual([UNKNOWN]);
    const blurred = sheetPaths().flatMap((path) => selectorsOf(readSheet(path), "\\bblur\\("));
    expect(blurred).toEqual([UNKNOWN, IN_PORTRAIT]);
  });

  it("son jeton est un flou fort, qui laisse à peine deviner la forme", () => {
    const px = Number(
      /--hero-unknown-blur:\s*(\d+)px;/.exec(readSheet("../theme/tokens.css"))?.[1] ?? 0,
    );
    expect(px).toBeGreaterThanOrEqual(4);
  });
});
