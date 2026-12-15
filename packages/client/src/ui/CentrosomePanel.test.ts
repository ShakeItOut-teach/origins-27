import { MICRO, applyOrder, createPlayer, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatCount } from "../game/text";
import { troopLocked } from "../game/rankResearch";
import { TroopBar } from "./TroopBar";
import { CentrosomePanel } from "./CentrosomePanel";

/**
 * Le Centrosome plein écran (ADR 0087), repensé (ADR 0096) : ce qu'on a, ce qui naît, ce qu'on
 * peut faire naître ; puis sans texte (15/12/2026) : une ligne par cellule fille, cadenas et « ? »
 * pour les fermées, la barre du bas pour faire naître par lots.
 */
const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

/** Un joueur du palier 8, Centrosome bâti, le rang 2 recherché (lot 3), riche ou pauvre. */
function player(rich: boolean): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = (rich ? 100_000 : 0) * MICRO;
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
    troopRank: 2,
  };
}

const panel = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(CentrosomePanel, {
      state,
      lang: "fr",
      onOrder: nothing,
      onResearch: nothing,
    }),
  );
const bar = (state: PlayerState, troop: TroopId): string =>
  renderToStaticMarkup(createElement(TroopBar, { state, lang: "fr", troop, onOrder: nothing }));
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

/** Les ordres donnés l'un après l'autre, au même instant. */
function ordered(state: PlayerState, orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  }, state);
}

const hunters = (count: number): Order => ({ type: "trainTroop", troop: "hunter", count });

describe("le Centrosome : toutes les cellules filles dans l'ordre, une ligne chacune", () => {
  const state = player(true);
  const open = TROOP_IDS.filter((id) => troopShown(state, id));
  const locked = TROOP_IDS.filter((id) => troopLocked(state, id));
  const shown = TROOP_IDS.filter((id) => open.includes(id) || locked.includes(id));

  it("ouvertes et fermées mêlées dans l'ordre du niveau ; « +1 » pour les ouvertes seulement", () => {
    expect(open.length).toBeGreaterThan(2);
    expect(locked.length).toBeGreaterThan(2);
    const html = panel(state);
    const rows = [...html.matchAll(/data-testid="troop-row-([a-z]+)"/g)].map((m) => m[1]);
    expect(rows).toEqual(shown);
    expect(count(html, /data-testid="train-[a-z]+"/g)).toBe(open.length);
    for (const id of locked) expect(html).not.toContain(`data-testid="train-${id}"`);
  });

  it("une ouverte tient en deux lignes : nombre, attaque, défense, temps de naître, prix ; rien ne se déplie", () => {
    const html = panel(state);
    expect(count(html, /aria-pressed="true"/g)).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="troop-pick-hunter"/);
    const row = /data-testid="troop-row-hunter".*?<\/li>/.exec(html)?.[0] ?? "";
    expect(row).toMatch(/aria-label="Attaque \d+, défense \d+, naît en [^"]+"/);
    expect(row).toContain('class="costs');
    expect(row).not.toContain("aria-expanded");
    expect(html).not.toContain("troop-stats-");
    // La vitesse, la même pour toutes, n'est plus dite (demande du propriétaire, 15/12/2026).
    expect(html).not.toContain("Vitesse");
    expect(html).not.toContain("même vitesse");
  });

  it("une fermée : silhouette sous cadenas, qui sonne sourd ; son « ? » dit son niveau et mène à sa recherche", () => {
    const html = panel(state);
    for (const id of locked) {
      const row = new RegExp(`data-testid="troop-row-${id}".*?</li>`).exec(html)?.[0] ?? "";
      expect(row).toMatch(
        new RegExp(`aria-disabled="true"[^>]*data-locked=""[^>]*data-testid="troop-pick-${id}"`),
      );
      expect(row).toContain("icon-lock");
      expect(row).toMatch(
        new RegExp(`aria-expanded="false"[^>]*data-testid="troop-lock-help-${id}"`),
      );
      expect(row).toMatch(new RegExp(`hidden=""[^>]*data-testid="troop-how-${id}"`));
      expect(row).toMatch(
        new RegExp(
          `data-testid="troop-research-${id}">.*Cellules filles de niveau \\d\\s: recherche au Réticulum`,
        ),
      );
      expect(row).not.toMatch(/Attaque \d/);
    }
  });

  it("le nombre de cellules d'une ligne s'écrit à la façon de la langue (« 1 200 »)", () => {
    const many = { ...state, troops: { ...state.troops, hunter: 1200 } };
    const html = panel(many);
    expect(html).toContain(`data-testid="troop-hunter">${formatCount(1200, "fr")}<`);
  });

  it("l'entretien se lit par heure, plus par seconde", () => {
    const html = panel(ordered(state, [hunters(3)]));
    const upkeep = /data-testid="upkeep".*?<\/p>/.exec(html)?.[0] ?? "";
    expect(upkeep).toContain(" / h");
    expect(upkeep).not.toMatch(/\/s</);
  });
});

describe("la file des naissances (ADR 0096)", () => {
  it("une naissance en cours n'éteint rien : « +1 », « Naître » et « Max » restent allumés", () => {
    const busy = ordered(player(true), [hunters(3)]);
    const html = panel(busy);
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="train-hunter-max"/);
    expect(html).toContain('data-testid="training"');
    expect(html).toContain("en cours");
  });

  it("chaque lot a sa ligne, dans l'ordre, avec le temps qui reste et l'heure de fin", () => {
    const queued = ordered(player(true), [
      hunters(2),
      { type: "trainTroop", troop: "swift", count: 1 },
      hunters(4),
    ]);
    const html = panel(queued);
    expect(count(html, /data-testid="birth-\d"/g)).toBe(3);
    expect(html).toMatch(
      /data-testid="birth-0"[^]*?× 2[^]*?data-testid="birth-1"[^]*?× 1[^]*?data-testid="birth-2"[^]*?× 4/,
    );
    expect(count(html, /fin \d{2}:\d{2}/g)).toBe(3);
  });

  it("une file pleine le dit ; seul le dernier lot peut encore grossir", () => {
    let state = ordered(player(true), [hunters(1)]);
    const sorts = ["swift", "armored"] as const;
    for (let index = 0; index < BALANCE.training.queueSize; index++) {
      state = ordered(state, [
        { type: "trainTroop", troop: sorts[index % 2] ?? "swift", count: 1 },
      ]);
    }
    const last = state.trainingQueue.at(-1)?.troop ?? "swift";
    const html = panel(state);
    expect(html).toContain('data-testid="births-full"');
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).not.toMatch(new RegExp(`disabled=""[^>]*data-testid="train-${last}"`));
    expect(bar(state, "hunter")).toContain('data-testid="troop-bar-full"');
  });
});

describe("la barre de la cellule choisie", () => {
  it("ouverte : « +10 », « +100 » et « Max », sans nombre à taper", () => {
    const html = bar(player(true), "hunter");
    for (const lot of ["10", "100", "max"])
      expect(html).toContain(`data-testid="train-hunter-${lot}"`);
    expect(html).not.toContain("train-hunter-count");
  });

  it("trop pauvre : « Naître » et « Max » éteints, et ce qui manque est dit à côté", () => {
    const html = bar(player(false), "hunter");
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter-max"/);
    expect(html).toContain('data-testid="missing-brief"');
    expect(html).toContain('data-testid="troop-cost-sugar"');
  });
});

describe("ce qu'une naissance ajoute à l'entretien, dans la barre (ADR 0103)", () => {
  it("l'entretien ajouté, avec l'icône du sucre ; sans famine quand la production suit", () => {
    const fed = player(true);
    const state = { ...fed, organelles: { ...fed.organelles, mitochondrion: 5 } };
    const html = bar(state, "hunter");
    expect(html).toMatch(
      /data-testid="troop-upkeep"><span aria-label="Mange [^"]+ par heure"><svg/,
    );
    expect(html).not.toContain("troop-outruns");
  });

  it("sans production de sucre, la barre dit que la famine en tuera", () => {
    const html = bar(player(true), "hunter");
    expect(html).toContain('data-testid="troop-upkeep"');
    expect(html).toContain(
      '<p class="troop-bar-outruns" data-testid="troop-outruns">La production ne suivra plus\u00A0: sans récolte, la famine en tuera.</p>',
    );
  });
});

describe("le chemin du rang suivant, sous les cellules filles (lot 3, F-03)", () => {
  it("le rang 2 acquis : le rang 3 se recherche au Réticulum, et ses cellules n'ont pas de ligne", () => {
    const html = panel(player(true));
    expect(html).toMatch(
      /<button type="button" class="link-button rank-path" data-testid="rank-path">.*Cellules filles de niveau 3\s: recherche au Réticulum rugueux<\/button>/,
    );
    expect(html).toContain('data-glyph="organelle-reticulum"');
    expect(html).not.toContain('data-testid="train-rotifer"');
  });

  it("tous les rangs acquis : plus de chemin", () => {
    expect(panel({ ...player(true), troopRank: 5 })).not.toContain('data-testid="rank-path"');
  });
});
