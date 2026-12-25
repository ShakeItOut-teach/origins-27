import { MICRO, createPlayer, speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cellSlots, ringSlots } from "../game/cellSlots";
import { cellLegend } from "../game/cellLegend";
import { mountLive } from "../game/liveHooks.fixture";
import { HOLD_MS } from "../game/pressHold";
import { ARROW_KEYS } from "../game/slideLayout";
import type { Seats } from "../game/slideMarks";
import type { Layout, Movable } from "../game/slidePlace";
import {
  ARRANGE_OPENS_WITH,
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  TABLE_OPENS_WITH,
} from "../game/slideLook";
import { formatTimer, translate } from "../game/text";
import { elementTier, isOrganelleOpen } from "../game/unlock";
import { CellStage } from "./CellStage";
import { nextStep } from "../game/slideSteps";
import { NextStep } from "./NextStep";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { Slide } from "./Slide";
import { SlideLayer } from "./SlideLayer";
import { SlideOrganelle } from "./SlideOrganelle";
import { SlideLayer as SlideLayerPart } from "./SlideParts";
import { SlideTable } from "./SlideTable";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

/**
 * La lame de la cellule (ADR 0134, 0151) : la cellule dessinée au milieu, les organites gravés
 * autour, leur niveau visible ; la lame est là dès le premier toucher, les organites la rejoignent
 * à leur palier ; ailleurs que sur la Cellule, elle est cachée sans être retirée.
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
function layer(
  state: PlayerState,
  picked: Movable | null = null,
  saved: Layout = {},
  waiting?: Parameters<typeof SlideLayer>[0]["waiting"],
): string {
  const slots = ringSlots(state);
  return renderToStaticMarkup(
    createElement(SlideLayer, {
      state,
      lang: "fr",
      shown: true,
      slots,
      look: { ...SLIDE_LOOK_DEFAULT, layout: saved },
      onLook: noop,
      movable: true,
      choosing: picked !== null,
      picked,
      onPick: noop,
      onChoose: noop,
      onLift: noop,
      onHold: noop,
      aimed: nextStep(state)?.id ?? null,
      waiting,
    }),
  );
}

/** Le premier palier où s'ouvre un élément de la table. */
const tierOf = elementTier;

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Le premier palier où les organites se montrent. */
const SLOTS_TIER = elementTier("buildSlots");

describe("la pastille d'un organite sur la lame (ADR 0172)", () => {
  const badge = (id: string) => `data-testid="slot-badge-${id}"`;

  it("un coffre attend : le Symbiosome porte le point d'une récompense, dit à voix haute", () => {
    const html = layer(player(SLOTS_TIER), null, {}, { chests: { count: 3, tone: "reward" } });
    expect(html).toContain(badge("symbiosome"));
    expect(html).toMatch(/aria-label="Symbiosome, niveau 1, 3 à prendre"/);
  });

  it("plus de coffre : ni point, ni mot", () => {
    const html = layer(player(SLOTS_TIER));
    expect(html).not.toContain("slot-badge-");
    expect(html).toMatch(/aria-label="Symbiosome, niveau 1"/);
  });

  it("avant les organites, le Symbiosome tait son niveau", () => {
    const chests = { count: 3, tone: "reward" } as const;
    const html = layer(player(SLOTS_TIER - 1), null, {}, { chests });
    expect(html).toContain(badge("symbiosome"));
    expect(html).toContain('aria-label="Symbiosome, 3 à prendre"');
    expect(html).not.toContain("slot-level-symbiosome");
    expect(layer(player(SLOTS_TIER))).toContain("slot-level-symbiosome");
  });

  it("la Vacuole dit ce qui est nouveau dans le stock ; la défense se lit dans Récits", () => {
    const html = layer(
      player(8),
      null,
      {},
      { stock: { count: 2, tone: "alert" }, defense: { count: 1, tone: "alert" } },
    );
    expect(html).toContain(badge("vacuole"));
    expect(html).not.toContain(badge("wall"));
  });
});

describe("la lame de la cellule (ADR 0134)", () => {
  it("dès le premier toucher, la lame et la cellule au milieu (ADR 0151)", () => {
    const tier = SLOTS_TIER - 1;
    const state = player(tier);
    const markup = stage(state);
    expect(markup).toMatch(/data-testid="slide"[\s\S]*data-testid="the-cell"/);
    expect(markup).toContain(speciesOf(state).name);
  });

  it("une eau sombre, la même dans chaque zone ; par-dessus, le fond choisi (réponse du propriétaire)", () => {
    const markup = stage({ ...player(SLOTS_TIER), zone: 3 });
    expect(markup).not.toContain("--slide-field");
    expect(markup).toContain("--slide-stain:var(--slide-plain)");
  });

  it("la cellule vivante au milieu de la lame, son étiquette ; ni bouton Arranger, ni bascule (ADR 0150)", () => {
    const state = player(SLOTS_TIER);
    const markup = stage(state);
    expect(markup).toMatch(/data-testid="slide"[\s\S]*data-testid="the-cell"/);
    expect(markup).toContain(speciesOf(state).name);
    for (const tier of [SLOTS_TIER, tierOf(ARRANGE_OPENS_WITH), tierOf(TABLE_OPENS_WITH)]) {
      const later = stage(player(tier));
      expect(later).not.toContain("Arranger");
      // Ni l'ancien bouton, ni l'ancienne bascule de la vue (leurs attributs d'essai).
      expect(later).not.toContain('data-testid="slide-arrange"');
      expect(later).not.toContain('data-testid="cell-view-');
    }
  });

  it("l'appui long s'explique sous la lame, dès son palier, tant qu'il n'a pas servi", () => {
    expect(SLOTS_TIER).toBeLessThan(tierOf(ARRANGE_OPENS_WITH));
    const before = stage(player(SLOTS_TIER));
    expect(before).not.toContain("Gardez le doigt");
    expect(before).toContain('data-testid="cell-caption"');
    expect(stage(player(tierOf(ARRANGE_OPENS_WITH)))).toContain("Gardez le doigt sur un organite");
  });

  it("l'échelle « 10 µm » est au bout de la légende « Fig. 1 », sous la lame (ADR 0150, 0151)", () => {
    const markup = stage(player(SLOTS_TIER));
    expect(markup).toMatch(
      /data-testid="cell-caption">Fig\. 1\. — Votre cellule, vue au microscope\. · <span[^>]* data-testid="cell-scale">10\u00A0µm<\/span><\/p>/,
    );
    // Avant les organites aussi.
    expect(stage(player(SLOTS_TIER - 1))).toContain('data-testid="cell-scale"');
  });

  it("chaque organite ouvert, gravé, à sa place ; le Noyau reste au cœur de la cellule", () => {
    const state = player(SLOTS_TIER);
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
    expect(markup).toMatch(/data-testid="slot-level-mitochondrion">4</);
    expect(markup).toContain('aria-label="Mitochondrie, niveau 4"');
    // Il se déplace aussi aux flèches du clavier, qu'il annonce (G-19).
    expect(markup).toContain(`aria-keyshortcuts="${ARROW_KEYS}"`);
    expect(ARROW_KEYS).toBe("ArrowLeft ArrowRight ArrowUp ArrowDown");
    expect(markup).not.toContain("aria-pressed");
  });

  it("posé n'importe où, il y reste, en part de la plaque ; sa place se dit à voix haute (ADR 0182, F-11)", () => {
    const markup = layer(player(SLOTS_TIER), null, { mitochondrion: { x: 0.123, y: 0.02 } });
    const mito = /<button[^>]*data-testid="slot-mitochondrion"[^>]*>/.exec(markup)?.[0] ?? "";
    expect(mito).toContain("--x:0.123;--y:0.02");
    expect(mito).toContain(
      'aria-description="12\u00A0% depuis la gauche, 2\u00A0% depuis le haut"',
    );
  });

  it("le Noyau en chantier : sa pastille réunie se pose avec celles des organites (ADR 0182)", () => {
    const tier = Math.max(tierOf("constructionTimer"), tierOf("buildQueue"));
    const paid = { sugar: 0, bricks: 0 };
    const markup = layer({
      ...player(tier),
      construction: { organelle: "nucleus", toLevel: 3, endsAt: NOW + 90_000, helped: false },
      buildQueue: [{ organelle: "nucleus", toLevel: 4, paid }],
    });
    expect(markup).toMatch(
      /data-testid="slide-core"><span[^>]*data-testid="slot-joined"[\s\S]*data-testid="slot-queue-nucleus"/,
    );
    expect(markup.match(/data-testid="slot-timer"/g)).toHaveLength(1);
  });

  it("avant les organites, le Noyau n'a aucune pastille", () => {
    const early = player(SLOTS_TIER - 1);
    expect(
      layer({
        ...early,
        construction: { organelle: "nucleus", toLevel: 3, endsAt: NOW + 90_000, helped: false },
      }),
    ).not.toContain('data-testid="slide-core"');
  });

  it("pendant le réglage des couleurs, l'organite choisi le dit, à voix haute et d'un anneau", () => {
    const markup = layer(player(SLOTS_TIER), "mitochondrion");
    expect(markup).toMatch(/<button[^>]*aria-pressed="true"[^>]*data-testid="slot-mitochondrion"/);
  });

  it("ailleurs que sur la Cellule : la lame est cachée, la cellule y garde sa place", () => {
    const markup = stage(player(SLOTS_TIER, true), false);
    expect(markup).toMatch(/data-away="true"[^>]*data-testid="slide"/);
    expect(markup).toContain('data-testid="the-cell"');
  });

  it("le prochain pas n'est là que s'il y a quelque chose à faire maintenant", () => {
    const tier = SLOTS_TIER + 3;
    const card = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(NextStep, {
          step: nextStep(state),
          lang: "fr",
          onOpen: noop,
          Glyph: OrganelleGlyph,
        }),
      );
    expect(card(player(tier, true))).toContain('data-testid="next-step"');
    expect(card(player(tier, true))).toContain("Prochain pas");
    // Chaque icône de la carte est nommée par le « ? » de la Cellule (G-60) : pas de flèche seule.
    const icons = [...card(player(tier, true)).matchAll(/data-icon="([^"]+)"/g)].map((m) => m[1]);
    const named = cellLegend(player(tier, true), "fr").map((entry) => entry.id);
    for (const icon of icons) expect(named, icon).toContain(icon);
    expect(card(player(tier, false))).toBe("");
  });
});

describe("un organite sur la lame", () => {
  const state = player(SLOTS_TIER);
  const slot = cellSlots(state).find((one) => one.id === "mitochondrion");
  const drawn = (
    wash: "cobalt" | undefined,
    progress: number | null,
    more: {
      readonly aimed?: boolean;
      readonly queued?: number;
      readonly endsAt?: number;
      readonly tall?: boolean;
    } = {},
  ): string => {
    if (slot === undefined) return "";
    const queued = more.queued ?? slot.queued;
    const left = more.endsAt === undefined ? null : formatTimer(more.endsAt - NOW, "fr");
    const seat = { x: 3.25, y: 30, tall: more.tall ?? false };
    const seats: Seats = {
      pill: left === null && queued === 0 ? null : seat,
      name: more.aimed === true ? seat : null,
    };
    return renderToStaticMarkup(
      createElement(SlideOrganelle, {
        levels: true,
        lang: "fr",
        marked: {
          slot: { ...slot, queued, endsAt: more.endsAt ?? null },
          left,
          waiting: false,
          name: more.aimed === true ? translate("fr", "organelle.mitochondrion.name") : null,
        },
        seats,
        place: { x: 0.4, y: 0 },
        from: null,
        now: NOW,
        progress,
        wash,
        timers: true,
        aimed: more.aimed ?? false,
        pace: 0.37,
        picked: false,
        movable: false,
        drag: null,
        onClick: noop,
        onKeyDown: noop,
        onBlur: noop,
        handlers: HANDLERS,
      }),
    );
  };

  it("en chantier, le minuteur d'une seule unité prend la place du niveau ; sans chantier, le niveau (ADR 0152, G-06, G-07)", () => {
    if (slot === undefined || slot.level === 0) return;
    const level = new RegExp(`data-testid="slot-level-mitochondrion">${String(slot.level)}<`);
    const building = drawn(undefined, 0.5, { endsAt: NOW + 90_000 });
    expect(building).toContain(`data-testid="slot-timer">${formatTimer(90_000, "fr")}<`);
    expect(building).not.toMatch(level);
    // Le niveau reste dit à voix haute, et le temps qui reste.
    expect(building).toContain(
      `aria-label="Mitochondrie, niveau ${String(slot.level)}, fini dans ${formatTimer(90_000, "fr")}"`,
    );
    const resting = drawn(undefined, null);
    expect(resting).toMatch(level);
    expect(resting).not.toContain("slot-timer");
  });

  it("sous la minute, son nom à voix haute ne change pas chaque seconde ; la pastille, muette, garde les secondes (F-11)", () => {
    const label = (left: number): string =>
      /aria-label="([^"]+)"/.exec(drawn(undefined, 0.9, { endsAt: NOW + left }))?.[1] ?? "";
    expect(label(45_000)).toBe(label(44_000));
    expect(label(45_000)).toContain("fini dans 1 min");
    expect(drawn(undefined, 0.9, { endsAt: NOW + 45_000 })).toContain(
      'data-testid="slot-timer">45 s<',
    );
  });

  it("son lavis est un jeton de pigment, posé sur la gravure", () => {
    expect(drawn("cobalt", null)).toContain("--slide-wash:var(--pigment-cobalt)");
    expect(drawn("cobalt", null)).toContain('data-testid="slide-wash"');
    expect(drawn(undefined, null)).not.toContain('data-testid="slide-wash"');
  });

  it("il flotte à son rythme ; son niveau, sur sa pastille, ne flotte pas avec lui (G-51)", () => {
    const markup = drawn(undefined, null);
    expect(markup).toContain("--pace:0.37");
    expect(markup).toMatch(
      /data-testid="slide-float"[\s\S]*<\/span><\/span><span[^>]*data-testid="slot-level-mitochondrion"/,
    );
  });

  it("visé par le prochain pas : l'anneau signature et son nom", () => {
    expect(drawn(undefined, null, { aimed: true })).toContain('data-aimed="true"');
    expect(drawn(undefined, null, { aimed: true })).toMatch(/data-testid="slot-aim">Mitochondrie</);
    expect(drawn(undefined, null)).not.toContain("data-aimed");
    expect(drawn(undefined, null)).not.toContain("slot-aim");
  });

  it("des chantiers qui attendent leur tour : l'icône de la file et leur nombre (G-60)", () => {
    const markup = drawn(undefined, null, { queued: 2 });
    expect(markup).toMatch(/data-testid="slot-queue-mitochondrion">.*data-icon="queue".*<\/svg>2</);
    // L'organite le dit à voix haute.
    expect(markup).toContain(", 2 en file");
    expect(drawn(undefined, null)).not.toContain("slot-queue-");
    expect(drawn(undefined, null)).not.toContain("en file");
  });

  it("en chantier, le minuteur et la file ne font qu'une pastille : « 12 min · », l'icône de la file, leur nombre (propriétaire, 21/12/2026, « Oui », ADR 0152, décision 15)", () => {
    const left = formatTimer(90_000, "fr");
    const markup = drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 2 });
    expect(markup).toMatch(
      new RegExp(
        `data-testid="slot-joined"><span data-testid="slot-timer">${left}</span>` +
          `<span[^>]*>·</span><span[^>]*data-testid="slot-queue-mitochondrion">` +
          `<svg[^>]*data-icon="queue"[\\s\\S]*?</svg>2</span></span>`,
      ),
    );
    // Ni seconde file, ni second minuteur.
    expect(markup.match(/data-testid="slot-queue-mitochondrion"/g)).toHaveLength(1);
    expect(markup.match(/data-testid="slot-timer"/g)).toHaveLength(1);
    // L'organite dit toujours, à voix haute, le temps qui reste et les chantiers en file.
    expect(markup).toContain(`fini dans ${left}, 2 en file"`);
    expect(drawn(undefined, 0.5, { endsAt: NOW + 90_000 })).not.toContain("slot-joined");
  });

  it("là où l'eau est haute et étroite, la pastille réunie se range en hauteur, sans le point", () => {
    const markup = drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 1, tall: true });
    expect(markup).toContain("slide-mark-joined is-tall");
    expect(markup).not.toContain(">·<");
  });

  it("chaque pastille se pose là où le calcul la met, en pixels depuis le milieu de l'organite", () => {
    expect(drawn(undefined, 0.5, { endsAt: NOW + 90_000 })).toContain(
      "--mark-x:3.3px;--mark-y:30.0px",
    );
  });

  it("le chantier vivant : la part faite du minuteur encre la gravure", () => {
    expect(drawn(undefined, 0.25)).toContain("--done:0.25");
    expect(drawn(undefined, 0.25)).toContain('data-testid="slide-ink"');
    expect(drawn(undefined, null)).not.toContain('data-testid="slide-ink"');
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
        trigger: {},
        Glyph: OrganelleGlyph,
        ready: new Set<OrganelleId>(),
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
    expect(open).toMatch(/data-away="true"[^>]*data-testid="slide"/);
    expect(open).not.toContain('data-testid="cell-caption"');
    const before = stage(player(tierOf(TABLE_OPENS_WITH) - 1));
    expect(before).not.toContain("data-away");
    expect(before).toContain('data-testid="cell-caption"');
  });
});

describe("un organite pris (ADR 0178, 0182)", () => {
  const state = player(tierOf(ARRANGE_OPENS_WITH));

  it("pris, le lecteur d'écran apprend les quatre boutons ; à l'œil, la bulle dit de toucher la plaque", () => {
    const mounted = mountLive(Slide, {
      state,
      lang: "fr",
      shown: true,
      onPick: noop,
      look: SLIDE_LOOK_DEFAULT,
      onLook: noop,
      panel: null,
      onPanel: noop,
      aimed: null,
      onLift: noop,
      tip: "L'astuce",
      children: null,
    });
    const said = (): string => {
      const zone = walk(mounted.tree()).find(
        (one) => (one.props as { readonly role?: string }).role === "status",
      );
      return renderToStaticMarkup(zone);
    };
    expect(said()).toBe('<div role="status"></div>');
    propsOf(mounted.tree(), SlideLayerPart)?.onHold(true);
    expect(said()).toContain(
      `aria-hidden="true" data-testid="slide-tip">${translate("fr", "slide.place")}</p>`,
    );
    expect(said()).toContain(`class="voice-only">${translate("fr", "slide.held")}</span>`);
    for (const way of ["slide.goLeft", "slide.goRight", "slide.goUp", "slide.goDown"] as const)
      expect(translate("fr", way)).toMatch(/^Déplacer/);
    expect(translate("fr", "slide.held")).toContain("Déplacer");
    propsOf(mounted.tree(), SlideLayerPart)?.onHold(false);
    expect(said()).toBe('<div role="status"></div>');
  });

  it("démonté pendant la prise, il dit qu'il ne tient plus rien", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const holds: boolean[] = [];
    const mounted = mountLive(SlideLayer, {
      state,
      lang: "fr",
      shown: true,
      slots: ringSlots(state),
      look: SLIDE_LOOK_DEFAULT,
      onLook: noop,
      movable: true,
      choosing: false,
      picked: null,
      aimed: null,
      onPick: noop,
      onChoose: noop,
      onLift: noop,
      onHold: (held) => holds.push(held),
    });
    const finger = {
      button: 0,
      pointerId: 1,
      clientX: 100,
      clientY: 100,
      currentTarget: { setPointerCapture: noop },
    };
    propsOf(mounted.tree(), SlideOrganelle)?.handlers.onPointerDown(finger);
    vi.advanceTimersByTime(HOLD_MS);
    propsOf(mounted.tree(), SlideOrganelle)?.handlers.onPointerUp(finger);
    mounted.tree();
    expect(holds).toEqual([true]);
    mounted.unmount();
    expect(holds).toEqual([true, false]);
    vi.useRealTimers();
  });
});
