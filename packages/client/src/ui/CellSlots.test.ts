import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AimedSlot } from "../game/aimedSlot";
import { NucleusMenuContext, NucleusMenuShown } from "../game/nucleusMenu";
import { nextStep } from "../game/slideSteps";
import { elementTier, isVisible } from "../game/unlock";
import { CellSlots } from "./CellSlots";

/** Le Noyau, au cœur de la cellule sur la lame (ADR 0151) : son niveau sur une pastille, le menu. */
const NOW = Date.UTC(2026, 11, 19, 9, 0);
const noop = (): void => undefined;

function player(tier: number, more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(3, NOW - 86_400_000, NOW);
  return { ...base, tier, ...more };
}

/** Le premier palier où s'ouvre un élément de la table. */
const tierOf = elementTier;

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

describe("le Noyau, au cœur de la cellule", () => {
  const slots = isVisible("buildSlots", 0) ? 0 : tierOf("buildSlots");
  // Le prochain pas vient de CellStage, par le contexte (F-16) : l'essai le pose comme lui.
  const core = (state: PlayerState, open: boolean | null = null): string =>
    withMenu(
      createElement(
        AimedSlot,
        { value: nextStep(state)?.id ?? null },
        createElement(CellSlots, { state, lang: "fr", onPick: noop }),
      ),
      open,
    );

  it("son niveau sur une pastille ; il dit qu'il ouvre le menu (règle F-11)", () => {
    const state = player(slots, {
      organelles: { ...createPlayer(3, 0, NOW).organelles, nucleus: 3 },
    });
    const markup = core(state, false);
    expect(markup).toMatch(/data-testid="nucleus-level">3</);
    expect(markup).toContain('aria-haspopup="menu"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-keyshortcuts="Shift+F10"');
    expect(core(state, true)).toContain('aria-expanded="true"');
  });

  it("en chantier avec une file : il garde son niveau et dit tout à voix haute ; sa pastille se pose avec celles de la lame (ADR 0182)", () => {
    const tier = Math.max(tierOf("constructionTimer"), tierOf("buildQueue"));
    const state = player(tier, {
      organelles: { ...createPlayer(3, 0, NOW).organelles, nucleus: 3 },
      construction: {
        organelle: "nucleus",
        toLevel: 4,
        endsAt: NOW + 60_000,
        durationMs: 60_000,
        helped: false,
      },
      buildQueue: [{ organelle: "nucleus", toLevel: 5, paid: { sugar: 0, bricks: 0 } }],
    });
    const markup = core(state);
    expect(markup).toMatch(/data-testid="nucleus-level">3</);
    expect(markup).toMatch(/aria-label="Noyau, niveau 3, fini dans [^"]+, 1 en file"/);
    expect(markup).not.toMatch(/slot-timer|data-icon="queue"/);
  });

  it("avant les organites, pas de noyau à toucher", () => {
    if (slots === 0) return;
    expect(core(player(slots - 1))).toBe("");
  });

  it("visé par le prochain pas : l'anneau signature ; sinon, rien", () => {
    const base = player(tierOf("stock"));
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
    expect(core(capped)).toMatch(/data-testid="slot-nucleus" data-aimed="true"/);
    // Un organite plus bas passe d'abord : le Noyau n'est pas visé.
    const low = level(3, 1);
    expect(nextStep(low)?.id).not.toBe("nucleus");
    expect(core(low)).not.toContain("data-aimed");
  });
});
