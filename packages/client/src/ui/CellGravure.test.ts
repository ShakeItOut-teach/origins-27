import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NucleusMenuContext, NucleusMenuShown } from "../game/nucleusMenu";
import { nextStep } from "../game/slideSteps";
import { isVisible } from "../game/unlock";
import { CellGravure } from "./CellGravure";
import { CellSlots } from "./CellSlots";

/**
 * Votre cellule au centre de la lame (ADR 0140) : la gravure de son stade, lavée de votre teinte,
 * qui récolte au toucher et ouvre le menu de la lame d'un appui long ; le Noyau, au cœur, porte son
 * niveau sur une pastille.
 */
const NOW = Date.UTC(2026, 11, 19, 9, 0);
const noop = (): void => undefined;

function player(tier: number, more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(3, NOW - 86_400_000, NOW);
  return { ...base, tier, ...more };
}

/** Le premier palier où s'ouvre un élément de la table. */
const tierOf = (id: Parameters<typeof isVisible>[0]): number =>
  Array.from({ length: 30 }, (_, tier) => tier).find((tier) => isVisible(id, tier)) ?? 99;

/** Rendu avec le menu de la lame, ouvert ou non ; sans menu (avant son palier), `open` vaut null. */
function withMenu(node: ReactNode, open: boolean | null): string {
  if (open === null) return renderToStaticMarkup(node);
  return renderToStaticMarkup(
    createElement(
      NucleusMenuContext,
      { value: noop },
      createElement(NucleusMenuShown, { value: open }, node),
    ),
  );
}

const cell = (state: PlayerState, open: boolean | null = null): string =>
  withMenu(createElement(CellGravure, { state, label: "Votre cellule", onTap: noop }), open);

describe("la gravure de la cellule (ADR 0140)", () => {
  it("la gravure de son stade, détourée, servie à part ; un seul bouton, qui se nomme", () => {
    expect(cell(player(0, { zone: 0 }))).toContain('src="/cellules/cellule-bacterium.webp"');
    expect(cell(player(0, { zone: 2 }))).toContain('src="/cellules/cellule-eukaryote.webp"');
    expect(cell(player(0, { zone: 4 }))).toContain("/cellules/cellule-multicellular.webp");
    const markup = cell(player(0));
    expect(markup).toMatch(/<button[^>]*aria-label="Votre cellule"[^>]*data-testid="cell"/);
    expect(markup.match(/<button/g)).toHaveLength(1);
    expect(markup).toContain('alt=""');
  });

  it("lavée de la teinte du joueur, un jeton de pigment", () => {
    expect(cell(player(0, { pigment: "cobalt" }))).toContain("--cell-wash:var(--pigment-cobalt)");
    expect(cell(player(0, { pigment: "madder" }))).toContain("--cell-wash:var(--pigment-madder)");
  });

  it("avec le menu de la lame, elle dit qu'elle l'ouvre, s'il est ouvert, et sa touche ; sans, rien", () => {
    expect(cell(player(0))).not.toContain("aria-haspopup");
    expect(cell(player(0), false)).toContain('aria-haspopup="menu"');
    expect(cell(player(0), false)).toContain('aria-expanded="false"');
    expect(cell(player(0), true)).toContain('aria-expanded="true"');
    expect(cell(player(0), false)).toContain('aria-keyshortcuts="Shift+F10"');
  });
});

describe("le Noyau, au cœur de la gravure", () => {
  const slots = isVisible("buildSlots", 0) ? 0 : tierOf("buildSlots");
  const core = (state: PlayerState, open: boolean | null = null): string =>
    withMenu(createElement(CellSlots, { state, lang: "fr", onPick: noop }), open);

  it("son niveau sur une pastille ; il dit qu'il ouvre le menu (règle F-11)", () => {
    const state = player(slots, {
      organelles: { ...createPlayer(3, 0, NOW).organelles, nucleus: 3 },
    });
    const markup = core(state, false);
    expect(markup).toMatch(/class="cell-core-level" data-testid="nucleus-level">Niv\. 3</);
    expect(markup).toContain('aria-haspopup="menu"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-keyshortcuts="Shift+F10"');
    expect(core(state, true)).toContain('aria-expanded="true"');
  });

  it("avant les organites, pas de noyau à toucher", () => {
    if (slots === 0) return;
    expect(core(player(slots - 1))).toBe("");
  });

  it("visé par le prochain pas : l'anneau signature et son nom ; sinon, ni l'un ni l'autre", () => {
    const base = player(tierOf("buildQueue"));
    const rich = { sugar: 1e9 * MICRO, bricks: 1e9 * MICRO, proteins: 1e9 * MICRO };
    const level = (nucleus: number, others: number): PlayerState => ({
      ...base,
      resources: { ...base.resources, ...rich },
      organelles: Object.fromEntries(
        Object.keys(base.organelles).map((id) => [id, id === "nucleus" ? nucleus : others]),
      ) as PlayerState["organelles"],
    });
    // Le Noyau est le plus bas : le prochain pas le vise.
    const capped = level(1, 3);
    expect(nextStep(capped)?.id).toBe("nucleus");
    expect(core(capped)).toMatch(/class="cell-core[^"]*is-aimed/);
    expect(core(capped)).toContain('<span class="cell-core-aim" aria-hidden="true">Noyau</span>');
    // Un organite plus bas passe d'abord : le Noyau n'est pas visé.
    const low = level(3, 1);
    expect(nextStep(low)?.id).not.toBe("nucleus");
    expect(core(low)).not.toContain("is-aimed");
    expect(core(low)).not.toContain("cell-core-aim");
  });
});
