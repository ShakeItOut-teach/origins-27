import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { SheetOffer } from "./SheetOffer";

/**
 * Le Noyau monte par rotation (lot 3, ADR 0104) : sa fiche dit, avant qu'on touche, quels
 * organites il demande au bon niveau, chacun en lien vers sa fiche ; le bouton reste éteint.
 */
const T0 = 1_800_000_000_000;

afterEach(() => {
  setScience(true);
});

/** Un joueur du palier 4, riche, son Noyau au niveau 3 : le niveau 4 demande la ligne du rang 4. */
function player(organelles: Partial<PlayerState["organelles"]>): PlayerState {
  const base = createPlayer(7, T0, T0);
  const rich = 100_000 * MICRO;
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, nucleus: 3, ...organelles },
    resources: { sugar: rich, bricks: rich, proteins: rich },
  };
}

const render = (state: PlayerState, id: "nucleus" | "cilia" = "nucleus"): string =>
  renderToStaticMarkup(
    createElement(SheetOffer, {
      state,
      lang: "fr",
      id,
      level: state.organelles[id],
      planned: state.organelles[id],
      busy: false,
      capped: false,
      affordable: true,
      pinned: true,
      onGoFurther: () => undefined,
      onOpen: () => undefined,
      onAct: () => undefined,
    }),
  );

const words = (html: string): string => html.replace(/<[^>]*>/g, "");

describe("la fiche du Noyau dit ce que sa rotation demande, avant de toucher", () => {
  it("nomme chaque organite trop bas, avec le niveau qu'il lui faut, et éteint le bouton", () => {
    setScience(false);
    const html = render(player({ mitochondrion: 3, cilia: 1, ribosome: 2 }));
    expect(words(html)).toContain("Il vous manque : Cils 3, Fabrique 3");
    expect(html).toContain('data-testid="need-cilia"');
    expect(html).toContain('data-testid="need-ribosome"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="sheet-action"/);
  });

  it("les organites demandés se lisent au-dessus de la barre collée, jamais dedans", () => {
    const html = render(player({ mitochondrion: 3, cilia: 1, ribosome: 2 }));
    const bar = html.indexOf('data-testid="sheet-action-bar"');
    expect(html.indexOf('data-testid="need-cilia"')).toBeGreaterThan(-1);
    expect(html.lastIndexOf('data-testid="need-')).toBeLessThan(bar);
  });

  it("tout est au bon niveau : aucun refus, le bouton s'allume", () => {
    const html = render(player({ mitochondrion: 3, cilia: 3, ribosome: 3 }));
    expect(html).not.toContain('data-testid="missing-buildings"');
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="sheet-action"/);
  });

  it("un autre organite ne demande pas la rotation du Noyau", () => {
    const html = render(player({ nucleus: 5, mitochondrion: 1, cilia: 1, ribosome: 1 }), "cilia");
    expect(html).not.toContain('data-testid="missing-buildings"');
  });
});

describe("un chantier en cours, et la file ne peut pas le prendre", () => {
  const held = (state: PlayerState, isHeld: boolean): string =>
    renderToStaticMarkup(
      createElement(SheetOffer, {
        state,
        lang: "fr",
        id: "cilia",
        level: state.organelles.cilia,
        planned: state.organelles.cilia,
        busy: true,
        held: isHeld,
        nextIn: isHeld ? 90_000 : null,
        capped: false,
        affordable: true,
        pinned: true,
        onGoFurther: () => undefined,
        onOpen: () => undefined,
        onAct: () => undefined,
      }),
    );

  it("le prix reste dit, le bouton s'éteint, et il ne promet pas une file fermée", () => {
    setScience(false);
    const state = { ...player({ cilia: 1, mitochondrion: 3, ribosome: 3 }), tier: 2 };
    const html = held(state, true);
    // Avant la file : on dit quand le suivant pourra partir.
    expect(words(html)).toContain(
      "Un chantier à la fois\u00A0: le suivant peut commencer dans 1 min 30",
    );
    expect(html).toContain('data-testid="sheet-cost-time"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="sheet-action"[^>]*>Améliorer/);
    // La file ouverte et libre : le bouton met en file, allumé.
    const queued = held(state, false);
    expect(queued).toMatch(/<button[^>]*data-testid="sheet-action"[^>]*>Mettre en file/);
    expect(queued).not.toMatch(/disabled=""[^>]*data-testid="sheet-action"/);
    expect(queued).not.toContain("Un chantier à la fois");
  });
});
