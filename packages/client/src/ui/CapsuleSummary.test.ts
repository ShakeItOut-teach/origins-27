import type { HeroId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Reveal } from "../game/heroReveal";
import { heroMedalImage } from "../game/heroView";
import type { Lang } from "../game/text";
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
    createElement(CapsuleSummary, { reveals, lang, onSeeHeroes: () => undefined }),
  );

function itemOf(html: string, hero: HeroId): string {
  const items = html.split("<li>").filter((part) => part.includes(heroMedalImage(hero)));
  expect(items).toHaveLength(1);
  return items[0]?.split("</li>")[0] ?? "";
}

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
    expect(itemOf(html, RARE)).not.toContain("découvrir");
  });

  it("un héros entier déjà au joueur devient des essences : en clair, essences et ambre comptés", () => {
    const html = summary([revealFor("rare", "double"), revealFor("rare", "double"), other]);
    expect(locked(html, RARE)).toBe(false);
    expect(locked(html, OTHER)).toBe(true);
    expect(html).toContain("+145");
    expect(html).toContain("+6");
  });

  it("débloqué par un coffre, puis des essences dans un autre : en clair", () => {
    const html = summary([
      revealFor("rare", "new"),
      other,
      revealFor("rare", "cells", { known: true }),
    ]);
    expect(locked(html, OTHER)).toBe(true);
    expect(locked(html, RARE)).toBe(false);
  });

  it.each(["new", "formed"] as const)(
    "des essences, puis débloqué par un coffre suivant (%s) : en clair",
    (kind) => {
      const html = summary([revealFor("rare", "cells"), other, revealFor("rare", kind)]);
      expect(locked(html, OTHER)).toBe(true);
      expect(locked(html, RARE)).toBe(false);
    },
  );
});

describe("le « ? » du bilan (G-60)", () => {
  it.each([
    ["avec un héros à découvrir", [revealFor("rare", "new"), other], true],
    ["sans héros à découvrir", [revealFor("rare", "new")], false],
  ] as const)("explique chaque icône montrée, et aucune autre : %s", (_, reveals, lock) => {
    const html = renderToStaticMarkup(
      createElement(CapsuleOpening, {
        reveals,
        lang: "fr",
        onClose: () => undefined,
        onSeeHeroes: () => undefined,
      }),
    );
    const shown = [...summary(reveals).matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon);
    const named = [...html.matchAll(/data-legend="(\w+)"/g)].map(([, icon]) => icon);
    expect(new Set(named)).toEqual(new Set(shown));
    expect(named.includes("lock")).toBe(lock);
    expect(html.includes("Héros à découvrir")).toBe(lock);
  });
});
