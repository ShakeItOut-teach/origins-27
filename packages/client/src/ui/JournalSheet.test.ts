import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { battleFacing } from "../game/battleReport";
import { battleWhy } from "../game/battleWhy";
import { human } from "./battleSheet.fixture";
import { FoeBar, JournalSheet } from "./JournalSheet";
import { StoryNext } from "./StoryNext";

const { readFileSync } = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

/** Le confort des rapports (lot 2, ADR 0082), vu à l'écran. */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const noop = (): void => undefined;
/** L’espace insécable avant « : » (charte G-35). */
const NBSP = String.fromCharCode(0xa0);

const lost: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 20, strong: false, lost: 4 }],
    lines: [],
    total: 80,
    lossPercent: 100,
  },
  defender: { troops: [], lines: [], total: 200, lossPercent: null },
  attackerWon: false,
  kind: null,
};

function report(kind: Report["kind"], extra: Partial<Report> = {}): Report {
  return {
    at: NOW - 60_000,
    kind,
    won: true,
    who: "",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    ...extra,
  };
}

function render(
  reports: readonly Report[],
  full = true,
  seen = 0,
  more: Partial<PlayerState> = {},
): string {
  const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports, ...more };
  const actions = full ? { onOrder: () => true, onOpenOrganelle: noop } : {};
  return renderToStaticMarkup(
    createElement(JournalSheet, {
      state,
      lang: "fr",
      isNew: (one: Report) => one.at > seen,
      onClose: noop,
      ...actions,
    }),
  );
}

function next(shown: Report, full = true): string {
  const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports: [shown] };
  const actions = full ? { onOrder: () => true, onOpenOrganelle: noop } : {};
  return renderToStaticMarkup(
    createElement(StoryNext, { state, lang: "fr", report: shown, onClose: noop, ...actions }),
  );
}

describe("le journal", () => {
  it("un rapport par ligne, avec son titre", () => {
    const html = render([report("raid", { who: "o:99999", won: true })]);
    expect(html.match(/data-testid="journal-row"/g)).toHaveLength(1);
  });
});

describe("les tris des rapports", () => {
  it("les trois tris des rapports restent écrits (G-60)", () => {
    for (const reports of [[], [report("harvest")]]) {
      const html = render(reports);
      for (const word of ["Tous", "Combats", "Récoltes"]) expect(html).toContain(`>${word}<`);
      expect(html).not.toContain("edge-tabs");
      expect(html).not.toContain('data-icon="list"');
    }
  });
});

describe("le poids du journal", () => {
  it("le journal n'importe rien que le premier écran porte déjà (F-15)", () => {
    for (const file of ["./JournalSheet.tsx", "./JournalRow.tsx"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(source).not.toContain('"./EdgeTabs"');
      expect(source).not.toContain('"./WaitBadge.css"');
    }
  });
});

describe("les rapports, lot 2 du confort de jeu", () => {
  it("les récoltes à la suite tiennent sur une ligne qui fait les comptes (QV-04)", () => {
    const html = render([
      report("harvest", { sugar: 2_000_000 }),
      report("harvest", { sugar: 3_000_000 }),
      report("harvest", { sugar: 1_000_000 }),
    ]);
    expect(html).toContain("3 récoltes rentrées");
    expect(html.match(/data-testid="journal-group"/g)).toHaveLength(1);
    expect(html).not.toContain('data-testid="journal-row"');
    // Le bouton du groupe commence par un verbe, et dit ce qu'il fera (G-14).
    expect(html).toMatch(
      /aria-expanded="false"[^>]*data-testid="journal-group-open"[^>]*>Voir les récoltes </,
    );
  });

  it("le nom du rival se touche pour ne voir que ses rapports (QV-05)", () => {
    const shown = report("raid", { who: "o:99999", won: true });
    const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports: [shown] };
    const props = { state, lang: "fr" as const, report: shown, onClose: noop, onFoe: noop };
    expect(renderToStaticMarkup(createElement(StoryNext, props))).toContain(
      'data-testid="journal-foe"',
    );
  });

  it("la barre du filtre nomme le rival et propose tous les rapports", () => {
    const crowd = { cards: [{ ...human(), name: "Nova recens" }], taken: {} };
    const state: PlayerState = { ...createPlayer(7, SEASON, NOW), crowd };
    const props = { state, lang: "fr" as const, foe: report("raid", { who: "o:12" }), onAll: noop };
    const html = renderToStaticMarkup(createElement(FoeBar, props));
    expect(html).toContain("<strong>Nova recens</strong>");
    expect(html).toMatch(/data-testid="journal-foe-all"[^>]*>Tous les rapports</);
  });

  it("un rival sans nom garde sa minuscule au milieu du bouton", () => {
    const shown = report("spy", { who: "o:503" });
    const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports: [shown] };
    const props = { state, lang: "fr" as const, report: shown, onClose: noop, onFoe: noop };
    const words = "Ne voir que les rapports avec un rival";
    expect(renderToStaticMarkup(createElement(StoryNext, props))).toContain(words);
    expect(render([shown])).toContain(words);
  });

  it("un combat s'ouvre en rapport, depuis sa ligne (ADR 0168)", () => {
    const html = render([report("raid", { who: "o:99999", won: false, battle: lost })]);
    expect(html).not.toMatch(/cut-side-shape|data-relation/);
    expect(html).not.toMatch(/data-icon="(wild|rival|ally)"/);
    expect(html).toContain('data-testid="journal-battle"');
    expect(html).not.toContain('data-testid="journal-again"');
  });

  it("un autre joueur et un allié : aucune marque de camp dans la ligne (ADR 0177)", () => {
    const crowd = { cards: [human()], taken: {} };
    for (const kind of ["raid", "defense", "escort"] as const) {
      const html = render([report(kind, { who: "o:12", battle: lost })], true, 0, { crowd });
      expect(html).toContain('data-testid="journal-battle"');
      expect(html).not.toMatch(/cut-side-shape|data-relation/);
    }
  });

  it("un combat d'avant, sans son détail, s'ouvre aussi ; une récolte ou un demi-tour, non", () => {
    for (const kind of ["raid", "hunt", "defense", "leviathan", "escort"] as const)
      expect(render([report(kind, { who: "o:12" })])).toContain('data-testid="journal-battle"');
    for (const kind of ["harvest", "famine", "turnback", "spy"] as const)
      expect(render([report(kind, { who: "o:12" })])).not.toContain('data-testid="journal-battle"');
  });

  it("une attaque perdue dit la force qui manquait et mène à la Pouponnière (QV-06)", () => {
    const shown = { ...report("raid", { who: "o:99999", won: false }), battle: lost };
    const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports: [shown] };
    const { camps } = battleFacing("fr", state, shown);
    const key = battleWhy("fr", state, shown, camps).gap.label;
    // Une seule tournure, et le bon chiffre : 200 − 80 + 1, car à égalité la garde tient.
    expect(key).toContain("Il vous manquait 121 de force");
    expect(next(shown)).toContain('data-testid="journal-loss-fix"');
    expect(next(shown)).not.toContain("Il manquait");
  });

  it("« Refaire » refusé dit pourquoi, au lieu d'un bouton mort (QV-08)", () => {
    const html = next(report("raid", { who: "o:99999", won: false, battle: lost }));
    expect(html).toContain('data-testid="journal-again-refusal"');
    expect(html).not.toContain('data-testid="journal-again"');
  });

  it("sans les gestes branchés, le rapport reste comme avant", () => {
    const html = next(report("raid", { who: "o:99999", won: false, battle: lost }), false);
    expect(html).not.toContain('data-testid="journal-loss-fix"');
    expect(html).not.toContain('data-testid="journal-again-refusal"');
  });

  it("le point « nouveau » vient du dernier vu d'avant la visite, même chargé à la demande", () => {
    const reports = [
      report("raid", { at: NOW - 60_000, who: "o:99999", won: false, battle: lost }),
      report("raid", { at: NOW - 3_600_000, who: "o:99999", won: false, battle: lost }),
    ];
    // Le dernier vu d'avant la visite tombe entre les deux : seul le plus récent est nouveau.
    const html = render(reports, true, NOW - 600_000);
    expect(html.match(/data-testid="journal-new"/g)).toHaveLength(1);
    // Tout déjà vu : aucun point.
    expect(render(reports, true, NOW)).not.toContain('data-testid="journal-new"');
  });

  it("des récoltes nouvelles regroupées gardent la marque « nouveau », d'une autre forme que le point or", () => {
    const harvests = [
      report("harvest", { at: NOW - 60_000, sugar: 2_000_000 }),
      report("harvest", { at: NOW - 120_000, sugar: 3_000_000 }),
    ];
    const html = render(harvests, true, NOW - 600_000);
    expect(html).toMatch(/class="wait-badge is-alert" data-testid="journal-new"/);
    expect(html).not.toContain("story-row-new");
    expect(render(harvests, true, NOW)).not.toContain('data-testid="journal-new"');
  });
});

describe("le demi-tour du rival annoncé (ADR 0105)", () => {
  it("le titre dit cible changée, disparue ou protégée, et la ligne suivante dit pourquoi", () => {
    const cases = [
      ["ally", "cible changée", "Il est devenu votre allié"],
      ["human", "cible changée", "Une espèce humaine a pris sa place"],
      ["away", "cible disparue", "n’était plus à sa portée"],
      ["night", "cible protégée", "Votre nuit protégeait votre cellule"],
    ] as const;
    for (const [reason, title, why] of cases) {
      const html = render([report("turnback", { who: "o:12", reason })]);
      expect(html).toContain(`a fait demi-tour${NBSP}: ${title}`);
      expect(html).toContain('data-testid="journal-turnback"');
      expect(html).toContain(why);
      expect(html).toContain("Aucun combat, rien n’a été pris.");
      // Aucun combat : pas de rapport de combat à ouvrir, rien de gagné ni de perdu.
      expect(html).not.toContain('data-testid="journal-battle"');
      expect(html).not.toContain("cellules perdues");
    }
  });
});

describe("l'espionnage dans les Récits (ADR 0146)", () => {
  it("une ligne qui ne s'ouvre pas, et dessous ce que la sonde a vu ; déjoué, la sonde perdue", () => {
    const seen = report("spy", { who: "o:12", spy: { level: 4, defense: 18 } });
    const html = render([seen]);
    expect(html).toContain('data-kind="spy"');
    expect(html).toContain("Espionnage chez ");
    expect(html).toContain(`aria-label="il y a 1 min"`);
    expect(html).toContain(`Sa défense${NBSP}: 18.`);
    expect(html.match(/data-testid="journal-spy"/g)).toHaveLength(2);
    // Les phrases ne se lisent qu'à voix haute (G-60) : à l'écran, des icônes et des chiffres.
    expect(html).not.toMatch(/>[^<]*Sa défense/);
    expect(html).not.toMatch(/>[^<]*Espionnage chez/);
    expect(html).toContain('data-testid="legend-open"');
    // La légende fermée n'est ni montrée ni calculée (F-16).
    expect(html).not.toContain('data-testid="legend"');
    expect(html).not.toContain('data-testid="journal-battle"');
    // Le filtre sur l'adversaire marche aussi depuis un espionnage.
    expect(html).toContain('data-testid="journal-foe"');
    const failed = render([report("spy", { who: "o:12", won: false })]);
    expect(failed).toContain("Sonde perdue chez ");
    expect(failed).toContain("La sonde est perdue.");
  });
});

describe("la marque d'un groupe de récoltes (ADR 0177)", () => {
  it("la marque d'un groupe de récoltes est sur le bouton qui le déplie", () => {
    const harvests = [60_000, 120_000].map((ago) => report("harvest", { at: NOW - ago }));
    const html = render(harvests);
    const button = /<button[^>]*data-testid="journal-group-open".*?<\/button>/.exec(html)?.[0];
    expect(button).toMatch(/>Voir les récoltes <span[^>]*data-testid="journal-new"/);
    expect(html.match(/data-testid="journal-new"/g)).toHaveLength(1);
    expect(render(harvests, true, NOW)).toContain(">Voir les récoltes</button>");
  });
});

describe("ce qui ne s'ouvre pas ne porte pas de marque (ADR 0177)", () => {
  it("un espionnage, un demi-tour, une famine ou une récolte seule se lisent sur place", () => {
    for (const kind of ["spy", "turnback", "famine", "harvest"] as const) {
      const html = render([report(kind, { who: "o:12" })]);
      expect(html).toContain('data-testid="journal-row"');
      expect(html).not.toContain('data-testid="journal-new"');
    }
  });
});
