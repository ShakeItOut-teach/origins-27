import { MICRO, createPlayer, speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { SPOTS, settleLayout } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import { isOrganelleOpen, isVisible } from "../game/unlock";
import { CellStage } from "./CellStage";
import { CellViewSwitch } from "./CellViewSwitch";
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
      editing: picked !== null,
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

  it("la cellule vivante au milieu de la lame, son étiquette ; Arranger un palier plus tard", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = stage(state);
    expect(markup).toMatch(/data-testid="slide"[\s\S]*data-testid="the-cell"/);
    expect(markup).toContain(speciesOf(state).name);
    expect(markup).not.toContain('data-testid="slide-arrange"');
    expect(stage(player((SLOTS_TIER ?? 1) + 1))).toContain('data-testid="slide-arrange"');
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
    // Hors du mode Arranger, pas de place libre à toucher.
    expect(markup).not.toContain("slide-spot");
  });

  it("en mode Arranger, un organite choisi : chaque place libre se touche, nommée", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = layer(state, "mitochondrion");
    const spots = markup.match(/class="slide-spot"/g) ?? [];
    const ring = cellSlots(state).filter((slot) => slot.id !== "nucleus").length;
    expect(spots).toHaveLength(SPOTS.length - ring);
    expect(markup).toContain('aria-label="Place libre"');
    expect(markup).toContain('aria-pressed="true"');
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
  it("la bascule dit la vue ouverte, à l'encre et à voix haute", () => {
    const markup = renderToStaticMarkup(
      createElement(CellViewSwitch, { lang: "fr", view: "table", onView: noop }),
    );
    expect(markup).toMatch(/aria-pressed="false"[^>]*data-testid="cell-view-world"/);
    expect(markup).toMatch(/aria-pressed="true"[^>]*data-testid="cell-view-table"/);
    expect(markup).toContain("Tableau");
  });

  it("une ligne de sommaire par organite ouvert, son niveau écrit", () => {
    const state = player(SLOTS_TIER ?? 1);
    const markup = renderToStaticMarkup(
      createElement(SlideTable, { state, lang: "fr", onPick: noop, Glyph: OrganelleGlyph }),
    );
    const rows = markup.match(/class="slide-table-row"/g) ?? [];
    expect(rows).toHaveLength(cellSlots(state).length);
    expect(markup).toContain("Niv. 4");
  });
});
