import { HERO_RARITIES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { heroImage } from "../game/heroView";
import { readSheet } from "../game/tokenSheet.fixture";
import { CapsuleOpening } from "./CapsuleOpening";
import { sceneOf } from "./capsuleScene.fixture";
import { revealFor } from "./reveals.fixture";

const nothing = (): void => undefined;

const count = (html: string, part: string): number => html.split(part).length - 1;

describe("un héros débloqué ne se confond pas avec des essences (ADR 0166)", () => {
  it.each(HERO_RARITIES)("%s : une carte nette, « Héros débloqué », sa fête", (rarity) => {
    const html = sceneOf(revealFor(rarity, "new"));
    expect(html).toContain('data-testid="reveal-card"');
    expect(html).toContain("Héros débloqué");
    expect(html).toContain(`party-${rarity}`);
    expect(html).toContain('data-testid="hatch-party"');
    expect(html).not.toContain('data-testid="essence');
  });

  it("des essences : une goutte, autant d'essences que données, ni carte ni fête", () => {
    const html = sceneOf(revealFor("rare", "cells", { cells: 7, gathered: 19 }));
    expect(count(html, 'data-testid="essence"')).toBe(7);
    expect(html).toContain("+7");
    expect(html).toMatch(/19\s*\/\s*40/);
    expect(html).not.toContain('data-testid="reveal-card"');
    expect(html).not.toContain('data-testid="hatch-party"');
    expect(html).not.toContain("débloqué");
  });

  it("les essences sans but encore n'ont ni jauge ni compte ; un héros inconnu garde les siens (F-03)", () => {
    const early = { known: true, gauged: false, gathered: 19 };
    const html = sceneOf(revealFor("rare", "cells", early));
    expect(html).not.toContain("essence-gauge");
    expect(html).not.toMatch(/19\s*\/\s*40|Toutes ses étoiles/);
    expect(sceneOf(revealFor("rare", "cells"))).toContain("essence-gauge");
  });

  it("derrière les essences, la forme est noire si le héros est inconnu, nette sinon", () => {
    for (const known of [false, true]) {
      const reveal = revealFor("rare", "cells", { known });
      const html = sceneOf(reveal);
      expect(html).toMatch(
        new RegExp(`data-testid="essence-reveal"[^>]*data-known="${String(known)}"`),
      );
      expect(html).toContain(`src="${heroImage(reveal.hero)}"`);
    }
  });

  it("un héros inconnu porte le cadenas près de son nom, un héros à vous non", () => {
    const unknown = sceneOf(revealFor("rare", "cells"));
    expect(unknown).toMatch(
      /class="essence-hero"><span class="fact"[^>]*aria-label="Héros à découvrir".*?data-icon="lock".*?<strong>Ichtyosaure/,
    );
    expect(count(unknown, 'data-icon="lock"')).toBe(1);
    expect(sceneOf(revealFor("rare", "cells", { known: true }))).not.toContain('data-icon="lock"');
  });

  it("des essences qui réunissent un héros disent combien le coffre en a donné", () => {
    const html = sceneOf(revealFor("epic", "formed"));
    expect(html).toContain("+5");
    expect(html).toContain('aria-label="Essences pour Dunkleosteus\u00a0: 5"');
    expect(count(html, "--loot-lag")).toBe(4);
  });

  it("un héros déjà à vous : une carte qui dit ses essences, et la petite fête", () => {
    const double = sceneOf(revealFor("epic", "double"));
    expect(double).toContain("Déjà à vous");
    expect(double).toContain("+70");
    expect(double).toContain("party-again");
    expect(double).not.toContain("débloqué");
  });

  it("les accélérateurs, l'ambre et le rang sortent aussi, seulement une fois ouvert", () => {
    expect(count(sceneOf(revealFor("rare", "cells")), "--loot-lag")).toBe(3);
    expect(sceneOf(revealFor("rare", "cells"), { moment: "shaking" })).not.toContain("--loot-lag");
  });
});

describe("rien n'est dévoilé avant l'ouverture, et rien ne retient le joueur", () => {
  it("fermée ou qui vibre : ni carte, ni essence, ni nom du héros", () => {
    for (const moment of ["closed", "shaking"] as const) {
      const html = sceneOf(revealFor("mythic", "new"), { moment });
      expect(html).toContain(`is-${moment}`);
      expect(html).not.toMatch(/Mégalodon|Mythique|party-|reveal-word/);
      expect(html).not.toContain('data-testid="capsule-next"');
    }
  });

  it("« suivant » est là dès l'ouverture, en pleine fête comme à la suite", () => {
    expect(sceneOf(revealFor("mythic", "new"))).toContain("Ouvrir le suivant");
    expect(sceneOf(revealFor("mythic", "new"), { chain: true })).toContain("Ouvrir le suivant");
    expect(sceneOf(revealFor("mythic", "new"), { index: 2 })).toContain(
      'data-testid="capsule-next"',
    );
  });

  it("le dernier de plusieurs mène au bilan ; un coffre seul dit « Continuer » (ADR 0185)", () => {
    const last = sceneOf(revealFor("rare", "cells"), { index: 2 });
    expect(last).toContain("Voir le bilan");
    const alone = sceneOf(revealFor("rare", "cells"), {}, 1);
    expect(alone).toMatch(/data-testid="capsule-next"[^>]*>Continuer<\/button>/);
    expect(alone).not.toContain("bilan");
  });

  it("« ouvrir les autres » dit combien, et disparaît une fois lancé", () => {
    expect(sceneOf(revealFor("rare", "new"), {}, 10)).toContain("Ouvrir les 9 autres");
    expect(sceneOf(revealFor("rare", "new"), { chain: true }, 10)).not.toContain("autres");
  });

  it("la zone de la voix est dans la page, vide, avant l'ouverture", () => {
    const html = renderToStaticMarkup(
      createElement(CapsuleOpening, {
        reveals: [revealFor("mythic", "new")],
        lang: "fr",
        onClose: nothing,
      }),
    );
    expect(html).toMatch(/<p class="voice-only" role="status"[^>]*><\/p>/);
    expect(html).not.toContain("Mégalodon");
  });
});

describe("le mouvement de l'ouverture (G-50, G-52, G-54)", () => {
  const css = ["Hatch.css", "Essence.css", "ChestOverlay.css"]
    .map((name) => readSheet(`../ui/${name}`))
    .join("\n");

  it("seuls la place et l'opacité s'animent", () => {
    const shake = /@keyframes chest-shake \{[\s\S]*?\n\}/.exec(
      readSheet("../theme/motion.css"),
    )?.[0];
    expect(shake).toBeDefined();
    const all = `${css}\n${shake ?? ""}`;
    const frames = [...all.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((one) => one[1]);
    expect(frames.length).toBeGreaterThanOrEqual(10);
    for (const frame of frames)
      for (const [, name] of (frame ?? "").matchAll(/^ {4}([\w-]+):/gm))
        expect(["transform", "opacity"]).toContain(name);
  });

  it("le coffre vibre, jamais l'écran", () => {
    const shaken = [...css.matchAll(/([^{}]+)\{[^{}]*animation:[^;]*chest-shake/g)];
    expect(shaken).toHaveLength(3);
    for (const [, selector] of shaken)
      expect(selector?.trim()).toMatch(
        /(\.(capsule-shell|chest-box)|:is\(\.capsule-shell, \.capsule-lip\) img)$/,
      );
  });

  it("la capsule d'un Mythique tremble d'un seul morceau", () => {
    const shaken = /\.party-mythic:not\(\.is-calm\) ([^{]+?)\s*\{[^}]*chest-shake/.exec(css)?.[1];
    expect(shaken).toBe(":is(.capsule-shell, .capsule-lip) img");
    const html = sceneOf(revealFor("mythic", "new"));
    expect(html).toMatch(/<span class="capsule-shell"><img /);
    expect(html).toMatch(/<span class="capsule-lip"><img /);
  });

  it("aucune durée n'est écrite en dur", () => {
    expect(css.replace(/@keyframes[\s\S]*?\n\}/g, "")).not.toMatch(/\d(?:ms|s)\b/);
  });
});
