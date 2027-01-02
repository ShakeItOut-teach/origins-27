import { describe, expect, it } from "vitest";
import { PARTIES } from "../game/hatchParty";
import { readSheet, readTokens, ruleOf, sheetPaths } from "../game/tokenSheet.fixture";

const FILES = [
  "Heroes.css",
  "HeroCaps.css",
  "HeroMedal.css",
  "HeroNewsBand.css",
  "LeadFigure.css",
  "HeroActions.css",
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
  "HeroFormed.css",
  "EssenceGains.css",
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

const answers = (css: string, selector: string): readonly boolean[] => {
  const own = selector.replaceAll(".", "\\.");
  return [
    `@media \\(hover: hover\\) \\{\\s*${own}:hover \\{\\s*background: var\\(--raised\\);`,
    `\\n${own} \\{[^}]*transition: transform var\\(--dur-press\\)`,
    `\\n${own}:active \\{\\s*transform: translateY\\(1px\\);`,
    `prefers-reduced-motion: reduce\\) \\{\\s*${own}:active \\{\\s*transform: none;`,
  ].map((pattern) => new RegExp(pattern).test(css));
};
const ALL = [true, true, true, true];

describe("ce qui se touche répond, dans les pages des héros (G-12, G-15)", () => {
  it("une ligne de héros se lève au survol et descend à l'appui (G-12)", () => {
    expect(answers(readSheet("../ui/HeroGrowth.css"), "button.hero-row")).toEqual(ALL);
  });

  it("une marche et la carte de la collection répondent au survol et à l'appui (G-12)", () => {
    expect(answers(readSheet("../ui/MarchRows.css"), ".march-row")).toEqual(ALL);
    expect(answers(readSheet("../ui/MarchPicks.css"), ".march-pick")).toEqual(ALL);
    const lists = readSheet("../ui/HeroLists.css");
    expect(answers(lists, ".hero-card")).toEqual(ALL);
    expect(lists.indexOf(".hero-card:hover")).toBeGreaterThan(
      lists.indexOf(".hero-card.is-unknown"),
    );
  });

  it("une marche éteinte a le fond levé et le filet en pointillé (G-12)", () => {
    const off = ruleOf(readSheet("../ui/MarchPicks.css"), ".march-pick:disabled");
    expect(off).toContain("border-style: dashed");
    expect(off).toContain("background: var(--raised)");
  });

  it("le nom large d’un allié passe à la ligne, le coffre reste à l’écran (ADR 0247)", () => {
    const lists = readSheet("../ui/HeroLists.css");
    expect(lists).toMatch(/\.hero-task-text \{[^}]*minmax\(0, 1fr\)[^}]*min-width: 0/);
    expect(lists).toMatch(/\.hero-task-text strong \{[^}]*overflow-wrap: anywhere/);
  });

  it("un bouton-lien répond à l'appui (G-12, G-15)", () => {
    const css = readSheet("../theme/app.css");
    expect(css).toMatch(
      /\n:is\(\.glyph-button, \.link-button\) \{[^}]*transition: transform var\(--dur-press\)/,
    );
    expect(css).toMatch(
      /\n:is\(\.glyph-button, \.link-button\):active:not\(:disabled\) \{\s*transform: translateY\(1px\)/,
    );
    expect(css).toMatch(
      /reduce\) \{\s*:is\(\.glyph-button, \.link-button\):active:not\(:disabled\) \{\s*transform: none;/,
    );
  });
});

describe("« Suivi » prend la place de « Suivre » (ADR 0256)", () => {
  const css = readSheet("../ui/HeroSheet.css");

  it("« Suivi » garde la place et la taille de « Suivre »", () => {
    const followed = ruleOf(css, ".hero-followed");
    expect(followed).toContain("min-height: var(--touch)");
    expect(followed).toContain("background: var(--raised)");
    expect(ruleOf(css, ".hero-sheet .hero-actions .hero-followed")).toContain("flex: 1 1 200px");
    expect(ruleOf(css, ".hero-sheet .hero-actions .button")).toContain("flex-basis: 200px");
    expect(ruleOf(readSheet("../theme/app.css"), ".button")).toContain("min-height: var(--touch)");
  });

  it("le refus se met sous les deux boutons, dans la marge, sans rien pousser", () => {
    const refused = ruleOf(css, ".hero-sheet .hero-actions .hero-follow-refused");
    expect(refused).toContain("position: absolute");
    expect(refused).toContain("inset: calc(100% + var(--space-1)) 0 auto;");
    expect(ruleOf(css, ".hero-sheet .hero-actions")).toContain("position: relative");
  });
});

describe("la fête d'une étoile, autour du portrait (ADR 0173)", () => {
  const css = readSheet("../ui/HeroGrowth.css");
  const block = (selector: string): string => {
    const start = css.indexOf(`${selector} {`);
    if (start < 0) throw new Error(`règle absente : ${selector}`);
    return css.slice(start, css.indexOf("}", start));
  };

  it("la couronne d'une étoile reste effacée une fois la fête finie", () => {
    expect(block(".hero-portrait .hatch-party")).toMatch(/animation: hero-party [^;]*forwards;/);
  });

  it("le portrait revient à l'écran avec la place de sa couronne", () => {
    const margin = /scroll-margin-top: ([^;]+);/.exec(block(".hero-portrait"))?.[1] ?? "";
    const room = [...margin.matchAll(/var\((--[\w-]+)\)/g)]
      .map(([, name]) => Number.parseFloat(readTokens().value(name ?? "")))
      .reduce((sum, one) => sum + one, 0);
    const crown = Math.max(...PARTIES.star.garlands.map(({ off, size }) => off + size / 2));
    expect(room).toBeGreaterThanOrEqual(crown);
  });
});

describe("le héros pas encore découvert (propriétaire, 20/12/2026)", () => {
  const rule =
    /\.is-unknown \.hero-paper img \{([^}]*)\}/.exec(readSheet("../ui/HeroMedal.css"))?.[1] ?? "";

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
