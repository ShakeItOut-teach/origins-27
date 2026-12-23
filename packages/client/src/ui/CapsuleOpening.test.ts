import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CapsuleSteps } from "../game/capsuleSteps";
import type { Reveal } from "../game/heroReveal";
import { readSheet } from "../game/tokenSheet.fixture";
import { CapsuleOpening } from "./CapsuleOpening";
import { CapsuleScene } from "./CapsuleScene";
import { RARITIES, revealFor } from "./reveals.fixture";

const nothing = (): void => undefined;

function scene(reveal: Reveal, steps: Partial<CapsuleSteps> = {}, total = 3): string {
  const run = {
    steps: { index: 0, moment: "open" as const, chain: false, done: false, ...steps },
    calm: false,
    next: nothing,
    chain: nothing,
    touch: nothing,
  };
  const egg = { current: null };
  return renderToStaticMarkup(createElement(CapsuleScene, { run, reveal, total, lang: "fr", egg }));
}
const count = (html: string, part: string): number => html.split(part).length - 1;

describe("un héros débloqué ne se confond pas avec des essences (ADR 0166)", () => {
  it.each(RARITIES)("%s : une carte nette, « Héros débloqué », sa fête", (rarity) => {
    const html = scene(revealFor(rarity, "new"));
    expect(html).toContain('data-testid="reveal-card"');
    expect(html).toContain("Héros débloqué");
    expect(html).toContain(`party-${rarity}`);
    expect(html).toContain('data-testid="hatch-party"');
    expect(html).not.toContain('data-testid="essence');
  });

  it("des essences : une goutte, autant d'essences que données, ni carte ni fête", () => {
    const html = scene(revealFor("rare", "cells", { cells: 7, gathered: 19 }));
    expect(count(html, 'data-testid="essence"')).toBe(7);
    expect(html).toContain("+7");
    expect(html).toMatch(/19\s*\/\s*60/);
    expect(html).not.toContain('data-testid="reveal-card"');
    expect(html).not.toContain('data-testid="hatch-party"');
    expect(html).not.toContain("débloqué");
  });

  it("derrière les essences, la forme est noire si le héros est inconnu, en couleur sinon", () => {
    expect(scene(revealFor("rare", "cells"))).toContain("essence-drop is-unknown");
    expect(scene(revealFor("rare", "cells", { known: true }))).toContain("essence-drop is-known");
  });

  it("une étoile ou de l'ambre : une carte qui dit ce qu'elle apporte, et la petite fête", () => {
    const star = scene(revealFor("epic", "star"));
    expect(star).toContain("Une étoile de plus");
    expect(star).toContain("party-again");
    expect(star).not.toContain("débloqué");
    const amber = scene(revealFor("epic", "amber"));
    expect(amber).toContain("Changé en ambre");
    expect(amber).toContain("+30");
  });

  it("les accélérateurs et le rang sortent aussi, seulement une fois ouvert", () => {
    expect(count(scene(revealFor("rare", "cells")), "--loot-order")).toBe(2);
    expect(scene(revealFor("rare", "cells"), { moment: "shaking" })).not.toContain("--loot-order");
  });
});

describe("rien n'est dévoilé avant l'ouverture, et rien ne retient le joueur", () => {
  it("fermée ou qui vibre : ni carte, ni essence, ni nom du héros", () => {
    for (const moment of ["closed", "shaking"] as const) {
      const html = scene(revealFor("mythic", "new"), { moment });
      expect(html).toContain(`is-${moment}`);
      expect(html).not.toMatch(/Mégalodon|Mythique|party-|reveal-word/);
      expect(html).not.toContain('data-testid="capsule-next"');
    }
  });

  it("« suivant » est là dès l'ouverture, en pleine fête comme à la suite", () => {
    expect(scene(revealFor("mythic", "new"))).toContain("Ouvrir le suivant");
    expect(scene(revealFor("mythic", "new"), { chain: true })).toContain("Ouvrir le suivant");
    expect(scene(revealFor("mythic", "new"), { index: 2 })).toContain('data-testid="capsule-next"');
  });

  it("« ouvrir les autres » dit combien, et disparaît une fois lancé", () => {
    expect(scene(revealFor("rare", "new"), {}, 10)).toContain("Ouvrir les 9 autres");
    expect(scene(revealFor("rare", "new"), { chain: true }, 10)).not.toContain("autres");
  });

  it("la zone de la voix est dans la page, vide, avant l'ouverture", () => {
    const html = renderToStaticMarkup(
      createElement(CapsuleOpening, {
        reveals: [revealFor("mythic", "new")],
        lang: "fr",
        onClose: nothing,
        onSeeHeroes: nothing,
      }),
    );
    expect(html).toMatch(/<p class="capsule-said" role="status"[^>]*><\/p>/);
    expect(html).not.toContain("Mégalodon");
  });
});

describe("le mouvement de l'ouverture (G-50, G-52, G-54)", () => {
  const css = ["Hatch.css", "Essence.css", "ChestOverlay.css"]
    .map((name) => readSheet(`../ui/${name}`))
    .join("\n");

  it("seuls la place et l'opacité s'animent", () => {
    const frames = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((one) => one[1]);
    expect(frames.length).toBeGreaterThanOrEqual(10);
    for (const frame of frames)
      for (const [, name] of (frame ?? "").matchAll(/^ {4}([\w-]+):/gm))
        expect(["transform", "opacity"]).toContain(name);
  });

  it("le coffre vibre, jamais l'écran", () => {
    const shaken = [...css.matchAll(/([^{}]+)\{[^{}]*animation:[^;]*(?:capsule|chest)-shake/g)];
    expect(shaken).toHaveLength(3);
    for (const [, selector] of shaken)
      expect(selector?.trim()).toMatch(/\.(capsule-shell|chest-box)$/);
  });

  it("aucune durée n'est écrite en dur", () => {
    expect(css.replace(/@keyframes[\s\S]*?\n\}/g, "")).not.toMatch(/\d(?:ms|s)\b/);
  });
});
