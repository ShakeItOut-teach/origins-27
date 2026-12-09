import { MICRO, createPlayer, troopShown, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TroopBar } from "./TroopBar";
import { TroopPanel } from "./TroopPanel";

/**
 * Le Centrosome plein écran (décision du propriétaire du 09/12/2026, ADR 0087) : une ligne par
 * cellule fille, on en choisit une, ses boutons sont dans la barre du bas.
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
    createElement(TroopPanel, {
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

describe("le Centrosome : une ligne par cellule fille", () => {
  const state = player(true);
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));
  const locked = shown.find((id) => !troopUnlocked(state, id));

  it("chaque cellule fille montrée a sa ligne, qu'on touche pour la choisir", () => {
    expect(shown.length).toBeGreaterThan(4);
    const html = panel(state);
    expect(count(html, /data-testid="troop-pick-/g)).toBe(shown.length);
    // Sans choix, la première qu'on peut faire naître est choisie, et elle seule.
    expect(count(html, /aria-pressed="true"/g)).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="troop-pick-hunter"/);
  });

  it("une seule barre, celle de la cellule choisie ; « +1 » sur chaque ligne ouverte", () => {
    const html = panel(state);
    expect(count(html, /data-testid="troop-bar"/g)).toBe(1);
    expect(count(html, /data-testid="train-[a-z]+-max"/g)).toBe(1);
    expect(html).toContain('data-testid="train-hunter-max"');
    const open = shown.filter((id) => troopUnlocked(state, id));
    expect(count(html, /data-testid="train-[a-z]+"/g)).toBe(open.length);
  });

  it("une cellule fermée : pas de « +1 », sa ligne dit ce qui manque", () => {
    expect(locked).toBeDefined();
    const id = locked ?? "toxic";
    const html = panel(state);
    expect(html).not.toContain(`data-testid="train-${id}"`);
    const line = new RegExp(`data-testid="troop-row-${id}".*?</li>`).exec(html)?.[0] ?? "";
    expect(line).toContain("Il manque");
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

  it("une naissance en cours : les boutons s'éteignent, la barre dit pourquoi", () => {
    const rich = player(true);
    const busy = {
      ...rich,
      training: { troop: "hunter" as const, remaining: 3, nextAt: T0 + 60_000 },
    };
    const html = bar(busy, "hunter");
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter-max"/);
    expect(html).toContain('data-testid="training"');
    expect(bar(rich, "hunter")).not.toMatch(/disabled=""[^>]*data-testid="train-hunter-max"/);
  });
});
