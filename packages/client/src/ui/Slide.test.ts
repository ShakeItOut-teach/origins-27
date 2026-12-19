import { MICRO, createPlayer, speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { SPOTS, settleLayout } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import {
  ARRANGE_OPENS_WITH,
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  TABLE_OPENS_WITH,
} from "../game/slideLook";
import { isOrganelleOpen, isVisible } from "../game/unlock";
import { CellStage } from "./CellStage";
import { NextStep } from "./NextStep";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SlideLayer } from "./SlideLayer";
import { SlideOrganelle } from "./SlideOrganelle";
import { SlideTable } from "./SlideTable";

/**
 * La lame de la cellule (ADR 0134) : la cellule vivante au milieu, les organites gravés autour,
 * leur niveau visible ; la lame n'existe qu'avec les organites ; ailleurs que sur la Cellule,
 * elle est cachée sans être retirée.
 */
const NOW = Date.UTC(2026, 11, 19, 9, 0);
const RICH = { sugar: 1e7 * MICRO, bricks: 1e7 * MICRO, proteins: 1e7 * MICRO } as const;

function player(tier: number, rich = false): PlayerState {
  const base = createPlayer(3, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier,
    organelles: { ...base.organelles, mitochondrion: 4, nucleus: 2 },
    resources: rich ? { ...base.resources, ...RICH } : base.resources,
  };
}

const noop = (): void => undefined;
const stage = (state: PlayerState, shown = true): string =>
  renderToStaticMarkup(
    createElement(CellStage, {
      state,
      lang: "fr",
      shown,
      onPick: noop,
      onOpen: noop,
      onUnqueue: noop,
      children: createElement("section", {
        className: "lens lens-cell",
        "data-testid": "the-cell",
      }),
    }),
  );

const HANDLERS = {
  onPointerDown: noop,
  onPointerMove: noop,
  onPointerUp: noop,
  onPointerCancel: noop,
  onClickCapture: noop,
  onContextMenu: noop,
};

/** Les organites de la lame, chargés à la demande : dessinés ici sans attendre. */
function layer(state: PlayerState, picked: Movable | null = null): string {
  const slots = cellSlots(state).filter(
    (slot): slot is SlotLook & { readonly id: Movable } => slot.id !== "nucleus",
  );
  return renderToStaticMarkup(
    createElement(SlideLayer, {
      state,
      lang: "fr",
      slots,
      layout: settleLayout(
        slots.map((slot) => slot.id),
        {},
      ),
      look: SLIDE_LOOK_DEFAULT,
      movable: true,
      choosing: picked !== null,
      picked,
      drag: null,
      bind: () => HANDLERS,
      lifting: () => false,
      onPick: noop,
      onChoose: noop,
      onMove: noop,
    }),
  );
}

/** Le premier palier où s'ouvre un élément de la table. */
const tierOf = (id: Parameters<typeof isVisible>[0]): number =>
  Array.from({ length: 30 }, (_, tier) => tier).find((tier) => isVisible(id, tier)) ?? 99;

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Le premier palier où les organites se montrent. */
const SLOTS_TIER = Array.from({ length: 30 }, (_, tier) => tier).find((tier) =>
  isVisible("buildSlots", tier),
);

describe("la lame de la cellule (ADR 0134)", () => {
  it("avant les organites : la cellule seule, sans lame", () => {
    const tier = (SLOTS_TIER ?? 1) - 1;
    const markup = stage(player(tier));
    expect(markup).toContain('data-testid="the-cell"');
    expect(markup).not.toContain('data-testid="slide"');
  });

  it("la cellule vivante au milieu de la lame, son étiquette ; ni bouton Arranger, ni bascule (ADR 0137)", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = stage(state);
    expect(markup).toMatch(/data-testid="slide"[\s\S]*data-testid="the-cell"/);
    expect(markup).toContain(speciesOf(state).name);
    for (const tier of [SLOTS_TIER ?? 1, tierOf(ARRANGE_OPENS_WITH), tierOf(TABLE_OPENS_WITH)]) {
      const later = stage(player(tier));
      expect(later).not.toContain("slide-arrange");
      expect(later).not.toContain("cell-view");
      expect(later).not.toContain("Arranger");
    }
  });

  it("l'appui long s'explique sous la lame, dès son palier, tant qu'il n'a pas servi", () => {
    expect(SLOTS_TIER).toBeLessThan(tierOf(ARRANGE_OPENS_WITH));
    const before = stage(player(SLOTS_TIER ?? 1));
    expect(before).not.toContain("Gardez le doigt");
    expect(before).toContain('data-testid="cell-caption"');
    expect(stage(player(tierOf(ARRANGE_OPENS_WITH)))).toContain("Gardez le doigt sur un organite");
  });

  it("chaque organite ouvert, gravé, à sa place ; le Noyau reste au cœur de la cellule", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = layer(state);
    for (const id of ORGANELLE_IDS) {
      if (id === "nucleus") {
        // Le Noyau reste au cœur de la cellule (CellSlots), jamais sur le tour de la lame.
        expect(markup).not.toContain('data-testid="slot-nucleus"');
        continue;
      }
      const open = isOrganelleOpen(id, state.tier);
      expect(markup.includes(`data-testid="slot-${id}"`), id).toBe(open);
      if (open) expect(markup).toContain(`/organites/organite-${id}.webp`);
    }
    // Le niveau se lit sur l'étiquette (G-06).
    expect(markup).toMatch(/class="slide-level"[^>]*>4</);
    expect(markup).toContain('aria-label="Mitochondrie, niveau 4"');
    // Il se déplace aussi aux flèches du clavier, qu'il annonce (G-19).
    expect(markup).toContain('aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"');
    expect(markup).not.toContain("aria-pressed");
  });

  it("pendant le réglage des couleurs, l'organite choisi le dit, à voix haute et d'un double filet", () => {
    const markup = layer(player(SLOTS_TIER ?? 1), "mitochondrion");
    expect(markup).toMatch(/class="slide-organelle[^"]*is-picked[^"]*"[^>]*aria-pressed="true"/);
  });

  it("ailleurs que sur la Cellule : la lame est cachée, la cellule y garde sa place", () => {
    const markup = stage(player(SLOTS_TIER ?? 1, true), false);
    expect(markup).toContain('class="slide is-away"');
    expect(markup).toContain('data-testid="the-cell"');
  });

  it("le prochain pas n'est là que s'il y a quelque chose à faire maintenant", () => {
    const tier = (SLOTS_TIER ?? 1) + 3;
    const card = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(NextStep, { state, lang: "fr", onOpen: noop, Glyph: OrganelleGlyph }),
      );
    expect(card(player(tier, true))).toContain('data-testid="next-step"');
    expect(card(player(tier, true))).toContain("Prochain pas");
    expect(card(player(tier, false))).toBe("");
  });
});

describe("un organite sur la lame", () => {
  const state = player(SLOTS_TIER ?? 1);
  const slot = cellSlots(state).find((one) => one.id === "mitochondrion");
  const drawn = (wash: "cobalt" | undefined, progress: number | null): string =>
    slot === undefined
      ? ""
      : renderToStaticMarkup(
          createElement(SlideOrganelle, {
            lang: "fr",
            slot,
            spot: SPOTS[3] ?? { col: 0, row: 0 },
            now: NOW,
            progress,
            wash,
            timers: true,
            picked: false,
            movable: false,
            drag: null,
            onClick: noop,
            onKeyDown: noop,
            handlers: HANDLERS,
            lifting: () => false,
          }),
        );

  it("son lavis est un jeton de pigment, posé sur la gravure", () => {
    expect(drawn("cobalt", null)).toContain("--slide-wash:var(--pigment-cobalt)");
    expect(drawn("cobalt", null)).toContain('class="slide-wash"');
    expect(drawn(undefined, null)).not.toContain("slide-wash");
  });

  it("le chantier vivant : la part faite du minuteur encre la gravure", () => {
    expect(drawn(undefined, 0.25)).toContain("--done:0.25");
    expect(drawn(undefined, 0.25)).toContain('class="slide-ink"');
    expect(drawn(undefined, null)).not.toContain("slide-ink");
  });
});

describe("le tableau de la Cellule", () => {
  it("dans le tableau, « Voir la lame » ramène la cellule ; le noyau y ouvre aussi son menu", () => {
    const state = player(tierOf(TABLE_OPENS_WITH));
    const markup = renderToStaticMarkup(
      createElement(SlideTable, {
        state,
        lang: "fr",
        onPick: noop,
        onSlide: noop,
        hold: null,
        Glyph: OrganelleGlyph,
      }),
    );
    expect(markup).toMatch(/<button[^>]*data-testid="table-to-slide"[^>]*>Voir la lame</);
  });

  it("la vue gardée « tableau » cache la lame et montre le tableau, seulement une fois ouverte", () => {
    const shelf = {
      getItem: (key: string) => (key === CELL_VIEW_KEY ? "table" : null),
      setItem: noop,
    };
    vi.stubGlobal("window", { localStorage: shelf });
    const open = stage(player(tierOf(TABLE_OPENS_WITH)));
    // Le tableau, chargé à la demande, prend la place de la légende sous la lame.
    expect(open).toContain('class="slide is-away"');
    expect(open).not.toContain('data-testid="cell-caption"');
    const before = stage(player(tierOf(TABLE_OPENS_WITH) - 1));
    expect(before).not.toContain("is-away");
    expect(before).toContain('data-testid="cell-caption"');
  });

  it("une ligne de sommaire par organite ouvert, son niveau écrit", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = renderToStaticMarkup(
      createElement(SlideTable, {
        state,
        lang: "fr",
        onPick: noop,
        onSlide: noop,
        hold: null,
        Glyph: OrganelleGlyph,
      }),
    );
    const rows = markup.match(/class="slide-table-row"/g) ?? [];
    expect(rows).toHaveLength(cellSlots(state).length);
    expect(markup).toContain("Niv. 4");
  });
});
