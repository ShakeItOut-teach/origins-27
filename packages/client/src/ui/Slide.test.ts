import { MICRO, createPlayer, speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cellSlots } from "../game/cellSlots";
import { cellLegend } from "../game/cellLegend";
import type { SlotLook } from "../game/cellSlots";
import {
  ARROW_KEYS,
  CORE_CROWDING,
  SLIDE_SIZE,
  SPOTS,
  crowding,
  edgeSpot,
  isBeside,
  queuedSpots,
  settleLayout,
} from "../game/slideLayout";
import type { Movable, Spot } from "../game/slideLayout";
import {
  ARRANGE_OPENS_WITH,
  CELL_VIEW_KEY,
  SLIDE_LOOK_DEFAULT,
  TABLE_OPENS_WITH,
} from "../game/slideLook";
import { formatTimer } from "../game/text";
import { elementTier, isOrganelleOpen } from "../game/unlock";
import { CellStage } from "./CellStage";
import { nextStep } from "../game/slideSteps";
import { NextStep } from "./NextStep";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SlideLayer } from "./SlideLayer";
import { SlideOrganelle } from "./SlideOrganelle";
import { SlideTable } from "./SlideTable";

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
  saved: Readonly<Partial<Record<Movable, number>>> = {},
): string {
  const slots = cellSlots(state).filter(
    (slot): slot is SlotLook & { readonly id: Movable } => slot.id !== "nucleus",
  );
  const layout = settleLayout(
    slots.map((slot) => slot.id),
    saved,
  );
  return renderToStaticMarkup(
    createElement(SlideLayer, {
      state,
      lang: "fr",
      slots,
      layout,
      queued: queuedSpots(slots, layout),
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
      aimed: nextStep(state)?.id ?? null,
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

describe("la lame de la cellule (ADR 0134)", () => {
  it("dès le premier toucher, la lame et la cellule au milieu ; les organites attendent leur palier (ADR 0151)", () => {
    const tier = SLOTS_TIER - 1;
    const state = player(tier);
    const markup = stage(state);
    expect(markup).toMatch(/data-testid="slide"[\s\S]*data-testid="the-cell"/);
    expect(markup).toContain(speciesOf(state).name);
    // Les organites, chargés à la demande, ne sont pas même attendus avant leur palier.
    expect(markup).not.toContain("slide-organelle");
    expect(markup).not.toContain('role="status"');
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
      expect(later).not.toContain("slide-arrange");
      expect(later).not.toContain("cell-view");
      expect(later).not.toContain("Arranger");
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
    expect(markup).toContain(
      'data-testid="cell-caption">Fig. 1. — Votre cellule, vue au microscope. · <span class="cell-scale">10\u00A0µm</span></p>',
    );
    // Avant les organites aussi.
    expect(stage(player(SLOTS_TIER - 1))).toContain("cell-scale");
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
    expect(markup).toMatch(/class="[^"]*slide-level"[^>]*>4</);
    expect(markup).toContain('aria-label="Mitochondrie, niveau 4"');
    // Il se déplace aussi aux flèches du clavier, qu'il annonce (G-19).
    expect(markup).toContain(`aria-keyshortcuts="${ARROW_KEYS}"`);
    expect(ARROW_KEYS).toBe("ArrowLeft ArrowRight ArrowUp ArrowDown");
    expect(markup).not.toContain("aria-pressed");
  });

  it("la pastille réunie d'un chantier se sépare quand la file d'un voisin attend là où elle se poserait (ADR 0152, décision 15)", () => {
    const index = (col: number, row: number): number =>
      SPOTS.findIndex((spot) => spot.col === col && spot.row === row);
    const tier = Math.max(tierOf("constructionTimer"), tierOf("buildQueue"), SLOTS_TIER);
    const paid = { sugar: 0, bricks: 0 };
    const building = (neighbour: boolean): string => {
      const base = player(tier);
      return layer(
        {
          ...base,
          construction: {
            organelle: "mitochondrion",
            toLevel: 5,
            endsAt: NOW + 90_000,
            helped: false,
          },
          buildQueue: [
            { organelle: "mitochondrion", toLevel: 6, paid },
            ...(neighbour ? [{ organelle: "ribosome" as const, toLevel: 2, paid }] : []),
          ],
        },
        null,
        // Au bout de la rangée du haut, et la case de la colonne de côté juste dessous.
        { mitochondrion: index(1, 0), ribosome: index(0, 1) },
      );
    };
    const mito = (markup: string): string =>
      /<button[^>]*data-testid="slot-mitochondrion"/.exec(markup)?.[0] ?? "";
    expect(mito(building(false))).toContain("is-joined");
    expect(mito(building(false))).toContain("is-edge");
    expect(mito(building(true))).not.toContain("is-joined");
  });

  it("pendant le réglage des couleurs, l'organite choisi le dit, à voix haute et d'un anneau", () => {
    const markup = layer(player(SLOTS_TIER), "mitochondrion");
    expect(markup).toMatch(/class="slide-organelle[^"]*is-picked[^"]*"[^>]*aria-pressed="true"/);
  });

  it("ailleurs que sur la Cellule : la lame est cachée, la cellule y garde sa place", () => {
    const markup = stage(player(SLOTS_TIER, true), false);
    expect(markup).toContain('class="slide is-away"');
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
      readonly row?: number;
      readonly endsAt?: number;
      readonly joined?: boolean;
      readonly col?: number;
    } = {},
  ): string =>
    slot === undefined
      ? ""
      : renderToStaticMarkup(
          createElement(SlideOrganelle, {
            lang: "fr",
            slot: {
              ...slot,
              queued: more.queued ?? slot.queued,
              endsAt: more.endsAt ?? slot.endsAt,
            },
            spot: { col: more.col ?? SPOTS[3]?.col ?? 0, row: more.row ?? 0 },
            now: NOW,
            progress,
            wash,
            timers: true,
            aimed: more.aimed ?? false,
            joined: more.joined ?? true,
            edge: false,
            pace: 0.37,
            picked: false,
            movable: false,
            drag: null,
            onClick: noop,
            onKeyDown: noop,
            handlers: HANDLERS,
            lifting: () => false,
          }),
        );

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
    expect(drawn("cobalt", null)).toContain('class="slide-wash"');
    expect(drawn(undefined, null)).not.toContain("slide-wash");
  });

  it("il flotte à son rythme ; son niveau, sur sa pastille, ne flotte pas avec lui (G-51)", () => {
    const markup = drawn(undefined, null);
    expect(markup).toContain("--pace:0.37");
    expect(markup).toMatch(
      /class="slide-float"[\s\S]*<\/span><\/span><span class="[^"]*slide-level"/,
    );
  });

  it("visé par le prochain pas : l'anneau signature et son nom ; en bas de la lame, le nom passe au-dessus", () => {
    expect(drawn(undefined, null, { aimed: true })).toMatch(
      /class="slide-organelle[^"]*slot-aimed/,
    );
    expect(drawn(undefined, null, { aimed: true })).toMatch(/class="[^"]*slide-aim"/);
    expect(drawn(undefined, null, { aimed: true })).toContain(">Mitochondrie<");
    expect(drawn(undefined, null)).not.toContain("slot-aimed");
    expect(drawn(undefined, null)).not.toContain("slide-aim");
    expect(drawn(undefined, null, { aimed: true, row: 5 })).toMatch(
      /slot-aimed signature-ring is-low/,
    );
  });

  it("des chantiers qui attendent leur tour : l'icône de la file et leur nombre (G-60)", () => {
    const markup = drawn(undefined, null, { queued: 2 });
    // Le seul chiffre, comme le niveau : la pastille tient dans la largeur d'une case (T1-322).
    expect(markup).toMatch(/class="[^"]*slide-queued"[^>]*>.*data-icon="queue".*<\/svg>2</);
    // L'organite le dit à voix haute.
    expect(markup).toContain(", 2 en file");
    expect(drawn(undefined, null)).not.toContain("slide-queued");
    expect(drawn(undefined, null)).not.toContain("en file");
  });

  it("en chantier, le minuteur et la file ne font qu'une pastille : « 12 min · », l'icône de la file, leur nombre (propriétaire, 21/12/2026, « Oui », ADR 0152, décision 15)", () => {
    const left = formatTimer(90_000, "fr");
    const markup = drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 2 });
    expect(markup).toMatch(
      new RegExp(
        `class="slot-mark slot-mark-joined slide-joined"[^>]*><span data-testid="slot-timer">${left}</span>` +
          `<span class="slot-mark-dot">·</span><span class="slot-mark-in-queue"[^>]*data-testid="slot-queue-mitochondrion">` +
          `<svg[^>]*data-icon="queue"[\\s\\S]*?</svg>2</span></span>`,
      ),
    );
    expect(markup).not.toContain("slide-queued");
    expect(markup).not.toContain("slide-timer");
    expect(markup).toMatch(/class="slide-organelle[^"]*is-joined/);
    // L'organite dit toujours, à voix haute, le temps qui reste et les chantiers en file.
    expect(markup).toContain(`fini dans ${left}, 2 en file"`);
    // Là où la file d'un voisin occupe l'eau, les deux pastilles d'avant.
    const apart = drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 2, joined: false });
    expect(apart).toContain("slide-queued");
    expect(apart).toContain('data-testid="slot-timer"');
    expect(apart).not.toContain("slide-joined");
    expect(apart).not.toContain("is-joined");
    // Sans file, le minuteur seul.
    expect(drawn(undefined, 0.5, { endsAt: NOW + 90_000 })).not.toContain("slide-joined");
  });

  it("à côté d'une colonne, la pastille réunie se range en hauteur (la classe du rendu)", () => {
    expect(drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 1, col: 0, row: 2 })).toMatch(
      /class="slide-organelle[^"]*is-beside/,
    );
    expect(drawn(undefined, 0.5, { endsAt: NOW + 90_000, queued: 1, row: 0 })).not.toContain(
      "is-beside",
    );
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
    expect(open).toContain('class="slide is-away"');
    expect(open).not.toContain('data-testid="cell-caption"');
    const before = stage(player(tierOf(TABLE_OPENS_WITH) - 1));
    expect(before).not.toContain("is-away");
    expect(before).toContain('data-testid="cell-caption"');
  });
});

/** Des nombres liés par +, - et * (sans parenthèse), calculés comme `calc()` le ferait. */
function flat(text: string): number {
  const tokens = text.match(/[\d.]+|[+*-]/g) ?? [];
  let at = 0;
  const factor = (): number => {
    const token = tokens[at];
    at += 1;
    return token === "-" ? -factor() : Number(token);
  };
  const term = (): number => {
    let value = factor();
    while (tokens[at] === "*") {
      at += 1;
      value *= factor();
    }
    return value;
  };
  let total = term();
  while (tokens[at] === "+" || tokens[at] === "-") {
    const sign = tokens[at] === "-" ? -1 : 1;
    at += 1;
    total += sign * term();
  }
  return total;
}

/** Une formule de feuille faite de `calc()`, de `clamp()`, de parenthèses et de nombres, calculée. */
function solve(formula: string): number {
  let text = formula;
  const inner = /(clamp|calc)?\(([^()]*)\)/;
  for (let found = inner.exec(text); found !== null; found = inner.exec(text)) {
    const [low = 0, value = 0, high = 0] = (found[2] ?? "").split(",").map(flat);
    text = text.replace(
      found[0],
      String(found[1] === "clamp" ? Math.min(high, Math.max(low, value)) : low),
    );
  }
  return flat(text);
}

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

describe("une lame cachée ne bouge plus (règle F-16)", () => {
  it("ailleurs, les organites et l'anneau du prochain pas s'arrêtent", () => {
    expect(sheet("Slide.css")).toMatch(
      /\.slide\.is-away \.slide-organelle \*,\s*\.slide\.is-away \.slide-organelle::before \{\s*animation-play-state: paused;/,
    );
  });

  it("la cellule en petit : l'anneau du Noyau caché s'arrête aussi", () => {
    expect(sheet("CellSlots.css")).toMatch(
      /\.lens\.is-aside \.cell-core::before \{\s*animation-play-state: paused;/,
    );
  });

  it("le contour du focus est celui de la charte, jamais redéfini par une feuille de la Cellule", () => {
    for (const name of [
      "CellSlots.css",
      "SlideLayer.css",
      "BuildQueue.css",
      "SlideTools.css",
      "NextStep.css",
    ]) {
      expect(sheet(name), name).not.toContain(":focus-visible");
    }
  });

  it("l'anneau du prochain pas reste dans la case de l'organite visé (F-10)", () => {
    expect(sheet("SlotMarks.css")).toMatch(/\.slot-aimed::before \{[^}]*inset: 0;/);
  });

  it("en chantier, le minuteur se range selon le côté où sont les voisins (T1-322, F-10)", () => {
    const css = sheet("SlideLayer.css");
    // La formule de la feuille, calculée pour une case : 1 ou 0. La rangée du bas (`--low`) vient
    // de la classe `is-low` que le rendu pose sur la case.
    const read = (name: string, spot: { col: number; row: number }): number => {
      const formula = new RegExp(`${name}: ([^;]+);`).exec(css)?.[1] ?? "";
      const plain = formula
        .replace(/var\(--slide-last\)/g, String(SLIDE_SIZE - 1))
        .replace(/var\(--row\)/g, String(spot.row))
        .replace(/var\(--col\)/g, String(spot.col))
        .replace(/var\(--low\)/g, spot.row === SLIDE_SIZE - 1 ? "1" : "0")
        .replace(/var\((--[\w-]+)\)/g, (_, inner: string) => String(read(inner, spot)));
      return solve(plain);
    };
    for (const spot of SPOTS) {
      const onRow = spot.row === 0 || spot.row === SLIDE_SIZE - 1;
      const onRight = spot.col === SLIDE_SIZE - 1;
      const where = JSON.stringify(spot);
      // Voisins à gauche et à droite sur une rangée, dessus et dessous sur une colonne de côté.
      expect(read("--on-row", spot), where).toBe(onRow ? 1 : 0);
      expect(read("--on-right", spot), where).toBe(onRight ? 1 : 0);
      // La cellule est à droite de la colonne de gauche, à gauche de celle de droite.
      expect(read("--inward", spot), where).toBe(onRight ? -1 : 1);
      // Aux deux coins du haut, un voisin à côté et un dessous : le minuteur passe en biais.
      const topCorner = spot.row === 0 && (spot.col === 0 || onRight);
      expect(read("--top-corner", spot), where).toBe(topCorner ? 1 : 0);
    }
    // Sur une rangée, le minuteur passe à cheval sous la case ; sur une colonne, en bas de sa case,
    // sous la file (la place exacte est calculée plus bas, case par case).
    expect(css).toMatch(/\.slide-timer \{[^}]*calc\(var\(--on-row\) \* 50%\);/);
    // Le nom de l'organite visé en chantier passe sous ce débord (la moitié de la pastille).
    expect(css).toMatch(
      /\.is-building \.slide-aim \{[^}]*top: calc\(100% \+ var\(--font-size-1\) \/ 2 \+ var\(--space-2\)/,
    );
  });

  it("les couches de la lame sont des jetons, jamais un chiffre (F-08)", () => {
    expect(sheet("SlideLayer.css")).not.toMatch(/z-index:\s*\d/);
  });
});

/**
 * La file sur la lame (T1-322, F-10), calculée par les formules de la feuille, au téléphone : une
 * case de 40 px, la pastille de file (le bord, l'icône de 20 px, un chiffre de Plex Mono à 12 px,
 * la marge de droite), le niveau détouré de deux chiffres en Plex Mono à 13 px, le minuteur
 * « 12 min ».
 */
describe("la file sur la lame ne touche jamais un voisin (T1-322, F-10)", () => {
  const CASE = 40;
  const SPACE: Readonly<Record<string, number>> = { 1: 4, 2: 8, 3: 12, 5: 24, 6: 32 };
  const STEP = 4;
  const MARGIN = 8;
  const DIGIT = 12 * 0.6;
  const QUEUE = { w: 1 + 20 + DIGIT + STEP + 1, h: 22 };
  const TIMER = { w: 1 + STEP + 6 * DIGIT + STEP + 1, h: 14 };
  const LEVEL = { w: 2 * 13 * 0.6, h: 13 };
  const css = sheet("SlideLayer.css");
  type Box = readonly [number, number, number, number];

  /** Une propriété d'une règle de la feuille, dans le premier bloc de ce sélecteur qui la porte. */
  const rule = (selector: string, name: string): string => {
    const blocks = css.matchAll(
      new RegExp(`(?:^|\\n)${selector.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`, "g"),
    );
    for (const block of blocks) {
      const found = new RegExp(`(?:^|[\\s;])${name}: ([^;]+);`).exec(block[1] ?? "");
      if (found !== null) return found[1] ?? "";
    }
    return "";
  };
  /**
   * Une formule calculée pour une case : `%` est la case (ou la pastille, pour `translate`) ;
   * `given` impose la valeur de variables posées par le rendu (`--edge`). `--low` et `--beside`
   * viennent des classes que le rendu pose pour la case (`is-low`, `is-beside`).
   */
  /** Les variables que les classes du rendu posent pour une case. */
  const placed = (spot: Spot): Readonly<Record<string, number>> => ({
    low: spot.row === SLIDE_SIZE - 1 ? 1 : 0,
    beside: isBeside(spot) ? 1 : 0,
  });

  it("les classes du rendu posent la rangée du bas et le voisin du dessus ; ailleurs, 0", () => {
    expect(rule(".slide-organelle", "--low")).toBe("0");
    expect(rule(".slide-organelle", "--beside")).toBe("0");
    expect(rule(".slide-organelle.is-low", "--low")).toBe("1");
    expect(rule(".slide-organelle.is-beside", "--beside")).toBe("1");
  });
  const value = (
    formula: string,
    spot: Spot,
    percent: number,
    given: Readonly<Record<string, number>> = {},
  ): number => {
    let text = formula;
    for (let round = 0; round < 6 && text.includes("var("); round++) {
      text = text.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
        const fixed = given[name] ?? placed(spot)[name];
        if (fixed !== undefined) return String(fixed);
        if (name === "row") return String(spot.row);
        if (name === "col") return String(spot.col);
        if (name === "slide-size") return String(SLIDE_SIZE);
        if (name.startsWith("space-")) return String(SPACE[name.slice(6)] ?? Number.NaN);
        return `(${new RegExp(`--${name}: ([^;]+);`).exec(css)?.[1] ?? "NaN"})`;
      });
    }
    return solve(text.replace(/([\d.]+)%/g, (_, n: string) => String((Number(n) * percent) / 100)));
  };
  /** Les deux valeurs de `translate`, séparées hors des parenthèses. */
  const translateOf = (formula: string): [string, string] => {
    let depth = 0;
    let cut = -1;
    for (let at = 0; at < formula.length && cut < 0; at++) {
      const char = formula[at];
      if (char === "(") depth += 1;
      if (char === ")") depth -= 1;
      if (depth === 0 && /\s/.test(char ?? "") && formula.slice(0, at).trim() !== "") cut = at;
    }
    return cut < 0 ? [formula, "0"] : [formula.slice(0, cut), formula.slice(cut).trim()];
  };
  const queue = (spot: Spot, building: boolean): Box => {
    const pick = (name: string): string =>
      (building ? rule(".slide-organelle.is-building .slide-queued", name) : "") ||
      rule(".slide-queued", name);
    const [dx] = translateOf(
      pick("translate") || (/translateX\((.+)\)/.exec(pick("transform"))?.[1] ?? "0"),
    );
    const x = value(pick("left"), spot, CASE) + value(dx, spot, QUEUE.w);
    const y = value(pick("top"), spot, CASE);
    return [x, y, x + QUEUE.w, y + QUEUE.h];
  };
  const timer = (spot: Spot): Box => {
    const [dx, dy] = translateOf(rule(".slide-timer", "translate"));
    const x = value(rule(".slide-timer", "left"), spot, CASE) + value(dx, spot, TIMER.w);
    const y =
      CASE - value(rule(".slide-timer", "bottom"), spot, CASE) - TIMER.h + value(dy, spot, TIMER.h);
    return [x, y, x + TIMER.w, y + TIMER.h];
  };
  /** Le niveau, détouré, posé sur l'organite (propriétaire, 21/12/2026, ADR 0152, décision 13). */
  const levelAt = (): Box => {
    const right = value(rule(".slide-level", "right"), { col: 0, row: 0 }, CASE);
    const bottom = value(rule(".slide-level", "bottom"), { col: 0, row: 0 }, CASE);
    return [CASE - right - LEVEL.w, CASE - bottom - LEVEL.h, CASE - right, CASE - bottom];
  };
  const level = levelAt();
  const moved = (box: Box, spot: Spot): Box => [
    box[0] + spot.col * CASE,
    box[1] + spot.row * CASE,
    box[2] + spot.col * CASE,
    box[3] + spot.row * CASE,
  ];
  /** L'écart entre deux rectangles ; négatif s'ils se chevauchent. */
  const apart = (a: Box, b: Box): number =>
    Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
  /**
   * L'écart entre une pastille et l'anneau d'une case : aux bouts ronds par défaut, ou aux coins
   * arrondis de ce rayon.
   */
  const fromRing = (box: Box, spot: Spot, round = (box[3] - box[1]) / 2): number => {
    const cx = (spot.col + 0.5) * CASE;
    const cy = (spot.row + 0.5) * CASE;
    const x = Math.max(box[0] + round, Math.min(cx, box[2] - round));
    const y = Math.max(box[1] + round, Math.min(cy, box[3] - round));
    return Math.hypot(cx - x, cy - y) - round - CASE / 2;
  };
  /** L'écart entre un rectangle et une pastille aux bouts ronds, posée à plat. */
  const fromPill = (box: Box, pill: Box): number => {
    const r = (pill[3] - pill[1]) / 2;
    const y = (pill[1] + pill[3]) / 2;
    const dx = Math.max(box[0] - (pill[2] - r), pill[0] + r - box[2], 0);
    const dy = Math.max(box[1] - y, y - box[3], 0);
    return Math.hypot(dx, dy) - r;
  };
  const corner = (spot: Spot): boolean =>
    (spot.col === 0 || spot.col === SLIDE_SIZE - 1) &&
    (spot.row === 0 || spot.row === SLIDE_SIZE - 1);
  const bottomCorner = (spot: Spot): boolean =>
    spot.row === SLIDE_SIZE - 1 && (spot.col === 0 || spot.col === SLIDE_SIZE - 1);
  const stacked = (a: Spot, b: Spot): boolean =>
    a.col === b.col &&
    ((bottomCorner(a) && b.row === a.row - 1) || (bottomCorner(b) && a.row === b.row - 1));
  const where = (spot: Spot, building: boolean): string =>
    `${JSON.stringify(spot)} ${building ? "en chantier" : "au repos"}`;

  it("sur chaque case, en chantier ou non : ni l'anneau d'un voisin, ni son niveau, ni le bord de la lame", () => {
    for (const spot of SPOTS)
      for (const building of [true, false]) {
        const box = moved(queue(spot, building), spot);
        expect(box.every(Number.isFinite), where(spot, building)).toBe(true);
        // Le bord de la lame : son champ, et la marge autour.
        expect(box[0], where(spot, building)).toBeGreaterThanOrEqual(-MARGIN);
        expect(box[1], where(spot, building)).toBeGreaterThanOrEqual(-MARGIN);
        expect(box[2], where(spot, building)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
        expect(box[3], where(spot, building)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
        // Son niveau au repos, son minuteur en chantier : un cran d'écart.
        const own = moved(building ? timer(spot) : level, spot);
        expect(apart(box, own), where(spot, building)).toBeGreaterThanOrEqual(STEP);
        for (const other of SPOTS) {
          if (other === spot) continue;
          const also = `${where(spot, building)} / ${JSON.stringify(other)}`;
          expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
          expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
          // La file d'un voisin, au repos : aucune pastille n'en couvre une autre. Seule exception
          // connue : à un coin du bas, la file n'a d'eau qu'en biais, là où se pose celle de la case
          // du dessus ; elles ne se croisent que si toutes deux attendent.
          if (stacked(spot, other)) continue;
          expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
        }
      }
  });

  it("au repos, elle ne touche pas le minuteur d'un voisin en chantier, hors des coins", () => {
    for (const spot of SPOTS)
      for (const other of SPOTS) {
        if (other === spot || corner(spot) || corner(other)) continue;
        const box = moved(queue(spot, false), spot);
        expect(
          apart(box, moved(timer(other), other)),
          `${where(spot, false)} / ${JSON.stringify(other)}`,
        ).toBeGreaterThanOrEqual(2);
      }
  });

  it("en chantier, son minuteur ne touche pas l'anneau d'un voisin, ni le bord de la lame", () => {
    for (const spot of SPOTS) {
      const box = moved(timer(spot), spot);
      expect(box[0], JSON.stringify(spot)).toBeGreaterThanOrEqual(-MARGIN);
      expect(box[3], JSON.stringify(spot)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
      for (const other of SPOTS)
        if (other !== spot)
          expect(
            fromRing(box, other),
            `${JSON.stringify(spot)} / ${JSON.stringify(other)}`,
          ).toBeGreaterThanOrEqual(1);
    }
  });

  it("le niveau, détouré, reste sur son organite, sans toucher un voisin (ADR 0152, décision 13)", () => {
    // Dans sa case, sur le dessin, jamais à cheval sur le bord.
    expect(level[0]).toBeGreaterThanOrEqual(0);
    expect(level[1]).toBeGreaterThanOrEqual(0);
    expect(level[2]).toBeLessThanOrEqual(CASE);
    expect(level[3]).toBeLessThanOrEqual(CASE);
    for (const spot of SPOTS)
      for (const other of SPOTS) {
        if (other === spot) continue;
        const box = moved(level, spot);
        const also = `${JSON.stringify(spot)} / ${JSON.stringify(other)}`;
        expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
        // Le minuteur d'un voisin en chantier, aux bouts ronds.
        expect(fromPill(box, moved(timer(other), other)), also).toBeGreaterThanOrEqual(2);
      }
  });

  it("en chantier, sur une colonne de côté, la file et le minuteur laissent le dessin libre", () => {
    for (const spot of SPOTS) {
      if (spot.col !== 0 && spot.col !== SLIDE_SIZE - 1) continue;
      if (corner(spot)) continue;
      const file = moved(queue(spot, true), spot);
      const clock = moved(timer(spot), spot);
      expect(fromRing(file, spot), JSON.stringify(spot)).toBeGreaterThanOrEqual(0);
      expect(fromRing(clock, spot), JSON.stringify(spot)).toBeGreaterThanOrEqual(0);
      // L'une sur l'autre, du côté de la cellule : un cran d'écart, sans se couvrir.
      expect(apart(file, clock), JSON.stringify(spot)).toBeGreaterThanOrEqual(STEP);
    }
  });

  /*
   * En chantier, le minuteur et la file ne font qu'une pastille (propriétaire, 21/12/2026, « Oui »,
   * ADR 0152, décision 15). Sous une rangée, en long : « 12 min », un cran, le point, l'icône de
   * 20 px, le chiffre. À côté d'une colonne, en hauteur : le minuteur dessus, la file dessous, en
   * pilule comme toute pastille (G-45) : ses bouts ronds ont la moitié de son plus petit côté.
   */
  const JOINED_ROW = {
    w: 1 + STEP + 6 * DIGIT + STEP + DIGIT + 20 + DIGIT + STEP + 1,
    h: 22,
    r: 11,
  };
  const SIDE = { w: 1 + STEP + 6 * DIGIT + STEP + 1, h: 1 + STEP + 12 + 20 + 1 };
  const JOINED_SIDE = { ...SIDE, r: Math.min(SIDE.w, SIDE.h) / 2 };
  /**
   * La pastille réunie d'une case ; `edge` vaut 1 quand la case de la colonne de côté qui la
   * borde est occupée (`is-edge`, ui/SlideOrganelle.tsx) : elle s'aligne alors sur le bord de sa case.
   */
  const joined = (spot: Spot, edge = 1): { readonly box: Box; readonly round: number } => {
    const side = isBeside(spot);
    const given = { edge };
    const size = side ? JOINED_SIDE : JOINED_ROW;
    const pick = (name: string): string =>
      (side ? rule(".slide-organelle.is-beside .slide-joined", name) : "") ||
      rule(".slide-joined", name);
    const [dx, dy] = translateOf(pick("translate"));
    const x = value(pick("left"), spot, CASE, given) + value(dx, spot, size.w, given);
    const y = value(pick("top"), spot, CASE, given) + value(dy, spot, size.h, given);
    return { box: moved([x, y, x + size.w, y + size.h], spot), round: size.r };
  };
  const same = (a: Spot, b: Spot): boolean => a.col === b.col && a.row === b.row;

  it("en chantier, minuteur et file réunis : ni un anneau, ni un niveau, ni la file d'un voisin, ni le bord de la lame (ADR 0152, décision 15)", () => {
    for (const spot of SPOTS)
      for (const edge of edgeSpot(spot) === null ? [1] : [0, 1]) {
        const { box, round } = joined(spot, edge);
        const here = `${JSON.stringify(spot)} bord ${String(edge)}`;
        // Sans bord, la case de la colonne de côté est vide : rien à y toucher.
        const empty = edge === 0 ? edgeSpot(spot) : null;
        expect(box.every(Number.isFinite), here).toBe(true);
        expect(box[0], here).toBeGreaterThanOrEqual(-MARGIN);
        expect(box[1], here).toBeGreaterThanOrEqual(-MARGIN);
        expect(box[2], here).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
        expect(box[3], here).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
        // Le dessin de l'organite reste libre.
        expect(fromRing(box, spot, round), here).toBeGreaterThanOrEqual(0);
        for (const other of SPOTS) {
          if (same(other, spot) || (empty !== null && same(other, empty))) continue;
          const also = `${here} / ${JSON.stringify(other)}`;
          expect(fromRing(box, other, round), also).toBeGreaterThanOrEqual(2);
          expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
          // Un voisin dont la file attend là où la pastille se poserait : elle se sépare en deux.
          if (crowding(spot).some((near) => same(near, other))) continue;
          expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
        }
      }
  });

  it("sur une rangée, centrée sur son organite, sauf au bout quand la colonne de côté est occupée (propriétaire, 21/12/2026, « Oui »)", () => {
    for (const spot of SPOTS) {
      if (isBeside(spot) || corner(spot)) continue;
      const { box } = joined(spot, 0);
      expect((box[0] + box[2]) / 2, JSON.stringify(spot)).toBeCloseTo((spot.col + 0.5) * CASE);
      // Centrée au bout d'une rangée, elle toucherait l'anneau de la colonne de côté.
      const blocking = edgeSpot(spot);
      if (blocking !== null)
        expect(fromRing(box, blocking, JOINED_ROW.r), JSON.stringify(spot)).toBeLessThan(2);
    }
  });

  it("elle ne se sépare que pour un voisin dont la file la toucherait vraiment", () => {
    for (const spot of SPOTS)
      for (const near of crowding(spot))
        expect(
          apart(joined(spot).box, moved(queue(near, false), near)),
          `${JSON.stringify(spot)} / ${JSON.stringify(near)}`,
        ).toBeLessThan(2);
  });

  /*
   * Le Noyau en chantier : sa pastille (le minuteur seul, ou réuni à la file) se pose sous la
   * cellule, centrée sous lui, dans l'eau au-dessus de la rangée du bas ; son niveau reste au
   * milieu du médaillon (propriétaire, 21/12/2026, « Oui », ADR 0152, décision 15). Le Noyau, un
   * bouton de 48 px au centre des 4 × 4 cases du milieu (la lentille, `cqw`).
   */
  const TOUCH = 48;
  const corePill = (wide: number): Box => {
    const block =
      /\n\.cell-core-timer,\n\.cell-core-joined \{([^}]*)\}/.exec(sheet("CellSlots.css"))?.[1] ??
      "";
    const top = /\stop: ([^;]+);/.exec(block)?.[1] ?? "NaN";
    const lens = (SLIDE_SIZE - 2) * CASE;
    const text = top
      .replace(/var\(--space-(\d)\)/g, (_, n: string) => String(SPACE[n] ?? Number.NaN))
      .replace(/([\d.]+)cqw/g, (_, n: string) => String((Number(n) * lens) / 100))
      .replace(/([\d.]+)%/g, (_, n: string) => String((Number(n) * TOUCH) / 100));
    expect(block).toMatch(/left: 50%;[^}]*translate: -50% -100%;/);
    const middle = (SLIDE_SIZE / 2) * CASE;
    const bottom = middle - TOUCH / 2 + solve(text);
    return [middle - wide / 2, bottom - 22, middle + wide / 2, bottom];
  };

  it("le Noyau en chantier : sa pastille sous la cellule, centrée sous lui, sans toucher la rangée du bas ni une pastille voisine", () => {
    for (const [name, wide] of [
      // Le minuteur seul garde ses marges du Noyau : un cran et demi de chaque côté.
      ["minuteur", 1 + 2 * (2 * STEP) + 6 * DIGIT + 1],
      ["réunie", JOINED_ROW.w],
    ] as const) {
      const box = corePill(wide);
      expect(box.every(Number.isFinite), name).toBe(true);
      // Sous la cellule : plus bas que sa membrane, à sa plus grande taille (cell/draw.ts).
      expect(box[1] - (SLIDE_SIZE / 2) * CASE, name).toBeGreaterThanOrEqual(0.277 * 4 * CASE);
      for (const other of SPOTS) {
        const also = `${name} / ${JSON.stringify(other)}`;
        expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
        expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
        if (name === "réunie" && CORE_CROWDING.some((near) => same(near, other))) continue;
        expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
      }
    }
    for (const near of CORE_CROWDING)
      expect(apart(corePill(JOINED_ROW.w), moved(queue(near, false), near))).toBeLessThan(2);
  });

  it("le niveau perd sa pastille : un chiffre détouré, d'un trait net, sans halo (G-06, G-30)", () => {
    const marks = sheet("SlotMarks.css");
    expect(marks).toMatch(
      /\.slot-mark:not\(\.slot-mark-level\) \{[^}]*border: var\(--line\);[^}]*background: var\(--panel\);/,
    );
    expect(marks).toMatch(
      /\.slot-mark-level \{[^}]*-webkit-text-stroke: var\(--detour\);[^}]*paint-order: stroke fill;/,
    );
    expect(marks).not.toMatch(/text-shadow|drop-shadow|blur/);
    // Le Noyau aussi : son niveau n'a plus de marge de pastille.
    expect(sheet("CellSlots.css")).not.toMatch(/\.cell-core-level/);
  });
});
