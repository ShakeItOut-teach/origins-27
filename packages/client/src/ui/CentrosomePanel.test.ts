import { MICRO, applyOrder, createPlayer, troopShown, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { TroopBar } from "./TroopBar";
import { CentrosomePanel, pickTroop } from "./CentrosomePanel";
import { unfoldClosed } from "./ClosedTroops";

/**
 * Le Centrosome plein écran (ADR 0087), repensé (ADR 0096) : ce qu'on a, ce qui naît, ce qu'on
 * peut faire naître ; les cellules fermées repliées ; la fiche de celle qu'on touche.
 */
const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

/** Un joueur du palier 8, Centrosome bâti, riche ou pauvre. */
function player(rich: boolean): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = (rich ? 100_000 : 0) * MICRO;
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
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
    expect(html).toContain("Vitesse : la même pour toutes");
  });

  it("le « ×2 » se dit en mots : contre quelle proie la cellule frappe double", () => {
    const html = panel(state);
    expect(html).toMatch(
      /data-testid="troop-strong-hunter"[^]*?×2 contre les (amibes|proies molles)/,
    );
    expect(html).not.toContain('data-testid="troop-strong-carrier"');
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

describe("les gestes du Centrosome sont comptés (règle C-17)", () => {
  function memory() {
    const items = new Map<string, string>();
    return {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
  }

  afterEach(() => {
    countGesturesOn(null);
  });

  it("déplier les cellules fermées compte `lockedTroops` ; les replier ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    expect(unfoldClosed(false)).toBe(true);
    expect(unfoldClosed(true)).toBe(false);
    expect(pendingGestures(shelf)).toEqual({ lockedTroops: 1 });
  });

  it("toucher une ligne choisit sa cellule fille et compte `troopSheet`", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const chosen: TroopId[] = [];
    pickTroop("swift", (troop) => chosen.push(troop));
    expect(chosen).toEqual(["swift"]);
    expect(pendingGestures(shelf)).toEqual({ troopSheet: 1 });
  });
});
