import { HERO_RARITIES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Reveal } from "../game/heroReveal";
import { heroMedalImage, rarityName } from "../game/heroView";
import { declared } from "../game/sheetRules";
import type { Lang } from "../game/text";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { CapsuleOpening } from "./CapsuleOpening";
import { CapsuleSummary } from "./CapsuleSummary";
import { revealFor } from "./reveals.fixture";

vi.mock("../game/useLegend", () => ({
  useLegend: () => ({
    open: true,
    toggle: () => undefined,
    id: "legende",
    button: { current: null },
    panel: { current: null },
  }),
}));

vi.mock("../game/useCapsuleRun", () => ({
  useCapsuleRun: () => ({ steps: { index: 0, moment: "open", chain: false, done: true } }),
}));

const RARE: HeroId = "heros-ichtyosaure";
const OTHER: HeroId = "heros-dunkleosteus";
const other = revealFor("epic", "cells");

const summary = (reveals: readonly Reveal[], lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(CapsuleSummary, { reveals, lang, onContinue: () => undefined }),
  );

function itemOf(html: string, hero: HeroId): string {
  const items = html.split("<li").filter((part) => part.includes(heroMedalImage(hero)));
  expect(items).toHaveLength(1);
  return items[0]?.split("</li>")[0] ?? "";
}

const seenIn = (html: string): string => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

const locked = (html: string, hero: HeroId): boolean =>
  itemOf(html, hero).includes('data-testid="hero-lock"');

describe("le bilan cache les héros pas encore débloqués (propriétaire, 24/12/2026)", () => {
  it("des essences d'un héros inconnu : sous cadenas, et la voix dit qu'il reste à découvrir", () => {
    const reveals = [revealFor("rare", "cells"), revealFor("rare", "cells", { gathered: 12 })];
    const html = summary(reveals);
    expect(locked(html, RARE)).toBe(true);
    expect(itemOf(html, RARE)).toContain(">Ichtyosaure, à découvrir</span>");
    expect(itemOf(html, RARE)).toContain('<span aria-hidden="true">Ichtyosaure</span>');
    expect(itemOf(summary(reveals, "en"), RARE)).toContain(", to discover</span>");
  });

  it("des essences d'un héros déjà au joueur : en clair, sans rien à découvrir", () => {
    const html = summary([revealFor("rare", "cells", { known: true }), other]);
    expect(locked(html, OTHER)).toBe(true);
    expect(locked(html, RARE)).toBe(false);
    expect(itemOf(html, RARE)).toContain("<span>Ichtyosaure</span>");
    expect(itemOf(html, RARE)).not.toMatch(/découvrir|Débloqué/);
  });

  it("débloqué par un coffre, puis des essences dans un autre : en clair, et débloqué", () => {
    const html = summary([
      revealFor("rare", "new"),
      other,
      revealFor("rare", "cells", { known: true }),
    ]);
    expect(locked(html, OTHER)).toBe(true);
    expect(locked(html, RARE)).toBe(false);
    expect(seenIn(itemOf(html, RARE))).toMatch(/Ichtyosaure Rare Débloqué \+5/);
  });

  it.each(["new", "formed"] as const)(
    "des essences, puis débloqué par un coffre suivant (%s) : en clair, et débloqué",
    (kind) => {
      const html = summary([revealFor("rare", "cells"), other, revealFor("rare", kind)]);
      expect(locked(html, OTHER)).toBe(true);
      expect(locked(html, RARE)).toBe(false);
      expect(itemOf(html, RARE)).toContain("Débloqué");
    },
  );
});

describe("une ligne par héros, avec ses propres essences (ADR 0185)", () => {
  it("les essences de ses coffres s'additionnent sur sa ligne, et la barre dit le chemin", () => {
    const html = summary([
      revealFor("rare", "cells", { cells: 3, gathered: 8 }),
      other,
      revealFor("rare", "cells", { cells: 5, gathered: 13 }),
    ]);
    const mine = itemOf(html, RARE);
    expect(mine).toContain('aria-label="Essences pour Ichtyosaure\u00a0: 8"');
    expect(mine).toContain("rarity-rare");
    expect(mine).toMatch(/role="progressbar"[^>]*aria-valuemax="40"[^>]*aria-valuenow="13"/);
    expect(mine).toMatch(/aria-label="13[^"]*40 essences"/);
    expect(seenIn(itemOf(html, OTHER))).toContain("+5");
  });

  it("chaque ligne écrit la rareté de son héros, à l'œil et à la voix (G-57)", () => {
    for (const rarity of HERO_RARITIES)
      for (const reveal of [
        revealFor(rarity, "cells"),
        revealFor(rarity, "cells", { known: true }),
        revealFor(rarity, "new"),
      ])
        for (const lang of ["fr", "en"] as const)
          expect(itemOf(summary([reveal], lang), reveal.hero)).toContain(
            `<span class="capsule-summary-rarity">${rarityName(lang, rarity)}</span>`,
          );
  });

  it("un héros débloqué est en tête, sans barre ; les autres, du plus proche au plus loin", () => {
    const html = summary([
      revealFor("mythic", "cells", { gathered: 40 }),
      revealFor("uncommon", "cells", { gathered: 12 }),
      revealFor("rare", "new"),
      revealFor("common", "cells", { gathered: 9 }),
    ]);
    const order = [...html.matchAll(/medaillon\/([\w-]+)\.webp/g)].map(([, hero]) => hero);
    expect(order).toEqual([RARE, "heros-ammonite", "heros-coelacanthe", "heros-megalodon"]);
    expect(itemOf(html, RARE)).not.toMatch(/progressbar|heroCells/);
    expect(html.match(/Débloqué/g)).toHaveLength(1);
  });

  it.each([
    ["à cinq étoiles", { known: true, full: true, gathered: 9 }],
    ["au joueur avant le palier 4", { known: true, gauged: false, gathered: 9 }],
  ])("un héros sans barre va en bas, même s'il a réuni beaucoup d'essences : %s", (_, extra) => {
    const html = summary([
      revealFor("common", "cells", extra),
      revealFor("mythic", "cells", { gathered: 1 }),
    ]);
    const order = [...html.matchAll(/medaillon\/([\w-]+)\.webp/g)].map(([, hero]) => hero);
    expect(order).toEqual(["heros-megalodon", "heros-ammonite"]);
  });

  it("un héros à cinq étoiles le dit, sans barre ; avant que les héros grandissent, ni l'un ni l'autre", () => {
    const full = itemOf(summary([revealFor("rare", "cells", { known: true, full: true })]), RARE);
    expect(full).toContain("Toutes ses étoiles");
    const early = { known: true, gauged: false };
    const small = itemOf(summary([revealFor("rare", "cells", early)]), RARE);
    expect(small).not.toContain("Toutes ses étoiles");
    for (const html of [full, small]) {
      expect(html).not.toContain("progressbar");
      expect(html).toContain("+5");
    }
  });

  it("puis l'ambre et les accélérateurs, et un seul bouton, « Continuer »", () => {
    const html = summary([revealFor("rare", "double"), revealFor("rare", "double"), other]);
    expect(seenIn(html)).toMatch(/\+140 .*\+5 .*\+6 \+3 Continuer $/);
    expect(html).toContain('aria-label="Ambre gagnée\u00a0: 6"');
    expect(html).toContain('aria-label="Accélérateurs gagnés\u00a0: 3"');
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(seenIn(summary([other], "en"))).toMatch(/Continue $/);
  });

  it("ni ambre ni accélérateur : pas de ligne vide", () => {
    const html = summary([revealFor("rare", "new", { amber: 0, boosts: 0 })]);
    expect(html).not.toContain('data-testid="summary-gains"');
  });

  it("rien n'y dit qu'un coffre était garanti (ADR 0175)", () => {
    const batch = (guaranteed: boolean) =>
      summary([other, revealFor("uncommon", "new", { guaranteed })]);
    expect(batch(true)).toBe(batch(false));
    expect(batch(true)).not.toMatch(/garanti/i);
  });
});

describe("la liste défile, « Continuer » reste (F-10, F-11)", () => {
  const css = readSheet("../ui/ChestSummary.css");
  const head = readSheet("../ui/StageHead.css");

  it("le bilan défile dans la scène, et son pied reste collé en bas", () => {
    expect(declared(css, ".chest-summary", "overflow-y")).toBe("auto");
    expect(declared(css, ".chest-summary", "min-height")).toBe("calc(3 * var(--touch))");
    expect(declared(css, ".chest-summary", "position")).toBe("relative");
    expect(declared(css, ".chest-summary-foot", "position")).toBe("sticky");
    expect(declared(css, ".chest-summary-foot", "bottom")).not.toBeNull();
    expect(declared(css, ".chest-summary-foot", "background")).toBe("var(--night)");
    const over = ".capsule-stage.is-over, .chest-stage.is-summary";
    expect(declared(head, over, "grid-template-rows")).toBe("auto minmax(0, auto)");
    expect(declared(head, over, "align-content")).toBe("safe center");
  });

  it("dans un bilan, la légende pousse la suite ; pendant l'ouverture, elle se pose par-dessus", () => {
    expect(declared(head, ".stage-head .legend", "position")).toBeNull();
    expect(declared(head, ".stage-head .legend", "grid-column")).toBe("1 / -1");
    const opening = ".capsule-stage:not(.is-over) .stage-head .legend";
    const scene = readSheet("../ui/CapsuleOpening.css");
    expect(declared(scene, opening, "position")).toBe("absolute");
  });

  it("le pied couvre toute la largeur : aucun contour pointillé ne dépasse à côté du bouton", () => {
    expect(declared(css, ".chest-summary", "padding")).toBe("var(--space-1) var(--space-1) 0");
    expect(declared(css, ".chest-summary-foot", "margin")).toBe("0 calc(-1 * var(--space-1))");
  });

  it("les barres et les nombres de toutes les lignes s'alignent", () => {
    const list = readSheet("../ui/CapsuleSummary.css");
    const columns = "grid-template-columns: auto minmax(0, 1fr) auto;";
    expect(ruleOf(list, ".capsule-summary-list")).toContain(columns);
    const line = ruleOf(list, ".capsule-summary-list li").replace(/\s+/g, " ");
    expect(line).toContain("grid-column: 1 / -1;");
    expect(line).toContain(`${columns} grid-template-columns: subgrid;`);
    expect(line).toContain("column-gap: var(--space-3);");
  });

  it("le bouton est dans ce qui défile : les flèches du clavier font défiler la liste", () => {
    const html = summary([other]);
    expect(html).toMatch(/^<div class="chest-summary".*<\/button><\/div><\/div>$/);
  });
});

describe("le « ? » du bilan (G-60)", () => {
  it.each([
    ["avec un héros à découvrir", [revealFor("rare", "new"), other], true],
    ["sans héros à découvrir", [revealFor("rare", "new")], false],
  ] as const)("explique chaque icône montrée, et aucune autre : %s", (_, reveals, lock) => {
    const html = renderToStaticMarkup(
      createElement(CapsuleOpening, { reveals, lang: "fr", onClose: () => undefined }),
    );
    const shown = [...summary(reveals).matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon);
    const named = [...html.matchAll(/data-legend="(\w+)"/g)].map(([, icon]) => icon);
    expect(new Set(named)).toEqual(new Set(shown));
    expect(named.includes("lock")).toBe(lock);
    expect(html.includes("Héros à découvrir")).toBe(lock);
  });

  it.each([
    ["fr", "Essences gagnées pour un héros", "réunies"],
    ["en", "Essences gained for a hero", "gathered"],
  ] as const)("le ? du bilan dit des essences gagnées, pas réunies : %s", (lang, yes, no) => {
    const html = renderToStaticMarkup(
      createElement(CapsuleOpening, { reveals: [other, other], lang, onClose: () => undefined }),
    );
    const legend = html.split('data-testid="legend"')[1]?.split("</ul>")[0] ?? "";
    expect(legend).toContain(yes);
    expect(legend).not.toContain(no);
  });
});
