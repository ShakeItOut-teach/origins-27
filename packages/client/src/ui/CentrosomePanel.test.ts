import { MICRO, applyOrder, createPlayer, troopCarry, troopShown, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatAmount, formatCount } from "../game/text";
import { TroopBar } from "./TroopBar";
import { CentrosomePanel } from "./CentrosomePanel";

/**
 * Le Centrosome plein écran (ADR 0087), repensé (ADR 0096) : ce qu'on a, ce qui naît, ce qu'on
 * peut faire naître ; les cellules fermées repliées ; la fiche de celle qu'on touche.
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
      onGenes: nothing,
    }),
  );
const bar = (state: PlayerState, troop: TroopId): string =>
  renderToStaticMarkup(
    createElement(TroopBar, { state, lang: "fr", troop, onOrder: nothing, onGenes: nothing }),
  );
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

describe("le Centrosome : ce qu'on peut faire naître d'abord, les cellules fermées repliées", () => {
  const state = player(true);
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));
  const open = shown.filter((id) => troopUnlocked(state, id));
  const locked = shown.filter((id) => !troopUnlocked(state, id));

  it("une ligne et un « +1 » par cellule fille ouverte ; les fermées ne sont pas dépliées", () => {
    expect(open.length).toBeGreaterThan(2);
    expect(locked.length).toBeGreaterThan(2);
    const html = panel(state);
    expect(count(html, /data-testid="troop-pick-/g)).toBe(open.length);
    expect(count(html, /data-testid="train-[a-z]+"/g)).toBe(open.length);
    for (const id of locked) expect(html).not.toContain(`data-testid="troop-row-${id}"`);
    expect(html).toMatch(/aria-expanded="false"[^>]*data-testid="troops-closed"/);
    expect(html).toContain(`Fermées · ${String(locked.length)}`);
  });

  it("la cellule choisie ouvre sa fiche : attaque, défense, ce qu'elle porte, ce qu'elle mange, sa naissance", () => {
    const html = panel(state);
    expect(count(html, /aria-pressed="true"/g)).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="troop-pick-hunter"/);
    expect(count(html, /data-testid="troop-stats-/g)).toBe(1);
    const sheet = /data-testid="troop-stats-hunter".*?<\/div><\/dl>/.exec(html)?.[0] ?? "";
    for (const word of ["Attaque", "Défense", "Porte", "Mange", "Naît en"]) {
      expect(sheet).toContain(word);
    }
    expect(sheet).toContain(" / h");
    // « Porte » dit la charge du pillage, dans l'unité des ressources.
    const carry = formatAmount(troopCarry(state, "hunter"), "fr");
    expect(sheet).toContain(`<dt>Porte</dt><dd>${carry}</dd>`);
    expect(html).toContain("Vitesse : la même pour toutes");
    // Un trajet ne dépend pas que des gènes : Noyau, Cils, Flagelle, évolutions, lignée,
    // alliance, branches… La phrase les dit tous sans nommer ce qui n'est pas débloqué.
    expect(html).toContain("tout ce qui accélère ou ralentit votre organisme");
    expect(html).not.toContain("de vos gènes");
  });

  it("le multiplicateur se dit en mots, tiré de l'équilibrage : contre quelle proie la cellule frappe plus fort", () => {
    const html = panel(state);
    const times = String(BALANCE.hunt.strongMultiplier);
    expect(html).toMatch(
      new RegExp(
        `data-testid="troop-strong-hunter"[^]*?×${times} contre les (amibes|proies molles)`,
      ),
    );
    expect(html).not.toContain("{n}");
    expect(html).not.toContain('data-testid="troop-strong-carrier"');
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
  it("fermée : comment l'ouvrir, et le lien vers les gènes ; aucun bouton pour naître", () => {
    const state = player(true);
    const id = TROOP_IDS.find((t) => troopShown(state, t) && !troopUnlocked(state, t)) ?? "toxic";
    const html = bar(state, id);
    expect(html).toContain('data-testid="troop-how"');
    expect(html).toContain(`data-testid="troop-genes-${id}"`);
    expect(html).not.toContain(`train-${id}-max`);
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
      /data-testid="troop-upkeep">Entretien<strong><svg[\s\S]*?<\/svg>\+\d+ \/ h<\/strong><\/p>/,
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
