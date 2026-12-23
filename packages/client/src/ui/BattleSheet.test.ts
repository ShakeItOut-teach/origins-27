import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, HumanCard, PlayerState, Report } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BattleNames } from "../game/battleReport";
import { BattleSheet } from "./BattleSheet";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}.css`, import.meta.url), "utf8");

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const M = 1_000_000;

const fought: Battle = {
  mine: "attacker",
  attacker: {
    troops: [
      { troop: "hunter", count: 160, each: 20, strong: false, lost: 12 },
      { troop: "toxic", count: 120, each: 4, strong: false, lost: 0 },
    ],
    lines: [],
    total: 3680,
    lossPercent: 8,
    hero: { hero: "heros-helicoprion", level: 12, stars: 3, percent: 12 },
  },
  defender: {
    troops: [{ troop: "guardian", count: 84, each: 5, strong: false, lost: 21 }],
    lines: [{ key: "wall", value: 100, percent: 0, level: 7 }],
    total: 520,
    lossPercent: 25,
    hero: { hero: "heros-limule", level: 9, stars: 2, percent: 8 },
  },
  attackerWon: true,
  kind: null,
};

const simulated: Battle = {
  ...fought,
  defender: {
    troops: [],
    lines: [{ key: "guard", value: 912, percent: 0 }],
    total: 912,
    lossPercent: null,
  },
};

function report(extra: Partial<Report> = {}): Report {
  return {
    at: NOW - 60_000,
    kind: "raid",
    won: true,
    who: "o:12",
    sugar: 640 * M,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 12,
    battle: fought,
    ...extra,
  };
}

function old(extra: Partial<Report> = {}): Report {
  const { battle, ...rest } = report(extra);
  expect(battle).toBeDefined();
  return rest;
}

function human(): HumanCard {
  return {
    slot: 12,
    name: "Ragophe",
    hue: 0,
    tier: 6,
    zone: 0,
    scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
    week: 0,
    contest: 0,
    seenAt: 1,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
  };
}

function render(shown: Report, known = true, names?: BattleNames, crowd = false): string {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...base,
    reports: [shown],
    ...(crowd ? { crowd: { cards: [human()], taken: {} } } : {}),
  };
  return renderToStaticMarkup(
    createElement(BattleSheet, {
      state,
      lang: "fr",
      report: shown,
      known,
      names,
      onClose: () => undefined,
    }),
  );
}

const visible = (html: string): string =>
  html.replaceAll(/<span class="voice-only">[^<]*<\/span>/g, "").replaceAll(/<[^>]*>/g, " ");
const camp = (html: string, id: string): string =>
  new RegExp(`<section[^>]*data-testid="battle-${id}".*?</section>`, "s").exec(html)?.[0] ?? "";

describe("le rapport d'un combat (ADR 0168)", () => {
  it("dans l'ordre : l'issue, le bilan du pillage, les deux camps, l'explication", () => {
    const html = render(report());
    const order = ["battle-outcome", "battle-spoils", "battle-attacker", "battle-defender"].map(
      (id) => html.indexOf(`data-testid="${id}"`),
    );
    order.push(html.indexOf('data-testid="battle-why"'));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(visible(html)).toContain("Victoire");
    expect(visible(html)).toContain("+640");
    expect(visible(render(report({ won: false, sugar: 0 })))).toMatch(/Défaite.*Aucun butin/s);
  });

  it("rien ne bouge ni ne se minute : ni image, ni barre de lecture", () => {
    const html = render(report());
    expect(html).not.toMatch(/story-(plate|bars|scene|reader)/);
    expect(visible(html)).not.toMatch(/Pl\./);
  });

  it("chaque camp montre son héros, son niveau, ses étoiles, et ses cellules filles", () => {
    const html = render(report());
    const attack = camp(html, "attacker");
    expect(attack).toContain("Hélicoprion");
    expect(attack).toContain('aria-label="Niveau 12"');
    expect(attack.match(/data-testid="battle-troop"/g)).toHaveLength(2);
    expect(visible(attack)).toMatch(/160.*−12.*120.*0/s);
    const defense = camp(html, "defender");
    expect(defense).toContain("Limule");
    expect(visible(defense)).toMatch(/84.*−21/s);
  });

  it("votre camp se dit par un mot et une icône, jamais par la seule couleur (G-57)", () => {
    const html = render(report());
    expect(camp(html, "attacker")).toMatch(/is-mine.*data-icon="cell".*Vous/s);
    expect(camp(html, "defender")).not.toMatch(/is-mine|Vous/);
    const attacked = render(report({ kind: "defense", battle: { ...fought, mine: "defender" } }));
    expect(camp(attacked, "defender")).toMatch(/is-mine.*Vous/s);
  });

  it("le camp d'en face porte la forme de la carte : un rond, ou un losange pour un humain", () => {
    expect(render(report())).toContain('data-testid="side-mark" data-camp="pve"');
    expect(render(report(), true, undefined, true)).toContain(
      'data-testid="side-mark" data-camp="pvp"',
    );
  });

  it("un organisme simulé : sa garde, sans héros ni cellules filles, et aucune perte inventée", () => {
    const defense = camp(render(report({ battle: simulated })), "defender");
    expect(visible(defense)).toContain("912");
    expect(visible(defense)).toContain("Sans héros");
    expect(visible(defense)).toContain("Sans cellules filles");
    expect(defense).not.toMatch(/battle-troop"|battle-losses|battle-hero"/);
  });

  it("une chasse ne dit rien des héros", () => {
    const html = render(report({ kind: "hunt", battle: { ...simulated, kind: "soft" } }));
    expect(html).not.toMatch(/battle-no-hero|has-heroes/);
  });

  it("un vieux rapport sans détail reste lisible : l'issue, le butin, vos pertes, et l'aveu", () => {
    const html = render(old());
    expect(visible(html)).toMatch(/Victoire.*\+640.*−12.*n’a pas été gardé/s);
    expect(html).not.toMatch(/battle-facing|battle-why|battle-foe-at/);
  });

  it("un combat du fil, dont le butin est inconnu, ne parle ni de butin ni de suite", () => {
    const html = render(report({ sugar: 0 }), false);
    expect(html).not.toMatch(/battle-spoils|story-next/);
    const names = { attacker: "Ragophe", defender: "Limule", title: "Ragophe contre Limule" };
    const others = render(report(), false, names);
    expect(others).not.toMatch(/is-mine|foe-face|battle-spoils/);
    expect(visible(others)).not.toMatch(/Victoire|Défaite|Vous/);
  });
});

describe("le style du rapport", () => {
  const FILES = ["BattleSheet", "BattleFacing", "BattleWhy", "BattleFoeAt", "FoeFace"].map(sheet);

  it("les feuilles sont bien lues", () => {
    for (const css of FILES) expect(css).toMatch(/\{/);
  });

  it("chaque espacement est un pas de l'échelle (G-44)", () => {
    const bad = FILES.flatMap((css) =>
      [...css.matchAll(/^\s*(?:gap|margin|padding)(?:-[a-z-]+)?: ([^;]+);/gm)]
        .map((found) => found[1] ?? "")
        .filter(
          (value) =>
            value
              .replaceAll(/var\(--space-[1-6]\)|max\(|env\(safe-area-inset-bottom\)|[,)]/g, "")
              .split(/\s+/)
              .filter((part) => !["", "0", "auto"].includes(part)).length > 0,
        ),
    );
    expect(bad).toEqual([]);
  });

  it("aucun cadre dans les camps ni dans l'explication (G-49)", () => {
    for (const css of FILES.slice(1, 4))
      expect(css).not.toMatch(/\bborder(-(top|bottom|left|right))?: (?!0)/);
  });
});
