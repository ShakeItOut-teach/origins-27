import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cellSlots } from "../game/cellSlots";
import { canStep } from "../game/slideSteps";
import { TABLE_OPENS_WITH } from "../game/slideLook";
import { formatTimer, translate } from "../game/text";
import { elementTier } from "../game/unlock";
import { menuTrigger } from "../game/nucleusMenu";
import type { MenuTrigger } from "../game/nucleusMenu";
import type { HoldHandlers } from "../game/useHold";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SlideTable } from "./SlideTable";
import { walk } from "./heldHooks.fixture";

/** La grille du tableau (ADR 0150) : une case par organite ouvert, tout d'un coup d'œil. */
const NOW = Date.UTC(2026, 11, 19, 9, 0);
const RICH = { sugar: 1e7 * MICRO, bricks: 1e7 * MICRO, proteins: 1e7 * MICRO } as const;
const TABLE_TIER = elementTier(TABLE_OPENS_WITH);

function player(rich = false): PlayerState {
  const base = createPlayer(3, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: TABLE_TIER,
    organelles: { ...base.organelles, mitochondrion: 4, nucleus: 2 },
    resources: rich ? { ...base.resources, ...RICH } : base.resources,
  };
}

const noop = (): void => undefined;
const HOLD: HoldHandlers = {
  onPointerDown: noop,
  onPointerMove: noop,
  onPointerUp: noop,
  onPointerCancel: noop,
  onPointerLeave: noop,
  onClickCapture: noop,
  onContextMenu: noop,
};
const props = (
  state: PlayerState,
  hold: HoldHandlers | null = null,
  trigger: MenuTrigger = {},
) => ({
  state,
  lang: "fr" as const,
  onPick: noop,
  onSlide: noop,
  hold,
  trigger,
  Glyph: OrganelleGlyph,
  ready: new Set(cellSlots(state).flatMap((slot) => (canStep(state, slot.id) ? [slot.id] : []))),
});
const grid = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(SlideTable, props(state)));

/** Un fichier du composant, lu tel quel (le client n'a pas les types de Node). */
const read = (name: string): string =>
  (
    globalThis as unknown as {
      process: {
        getBuiltinModule: (module: "node:fs") => {
          readFileSync: (path: URL, encoding: "utf8") => string;
        };
      };
    }
  ).process
    .getBuiltinModule("node:fs")
    .readFileSync(new URL(name, import.meta.url), "utf8");

/** La case d'un organite, dans le dessin. */
const tile = (markup: string, id: string): string =>
  new RegExp(`<button[^>]*data-testid="table-${id}"[\\s\\S]*?</button>`).exec(markup)?.[0] ?? "";

describe("la pastille d'un organite dans le tableau (ADR 0172)", () => {
  it("un coffre attend : la case du Symbiosome le montre et le dit ; sinon rien", () => {
    const waiting = { chests: { count: 2, tone: "reward" } } as const;
    const html = renderToStaticMarkup(createElement(SlideTable, { ...props(player()), waiting }));
    expect(html).toContain('data-testid="table-badge-symbiosome"');
    expect(html).toMatch(/aria-label="Symbiosome[^"]*2 à prendre"/);
    expect(grid(player())).not.toContain("table-badge-");
  });

  it("en chantier, la pastille ne couvre pas le minuteur", () => {
    const css = read("./SlideTable.css");
    const tokens = read("../theme/tokens.css");
    const token = (name: string): number =>
      Number.parseFloat(new RegExp(`--${name}: ([\\d.]+)px;`).exec(tokens)?.[1] ?? "");
    const disc = token("touch") + token("space-2");
    const line = token("font-size-1");
    const bottom = disc + token("space-1");
    const timer = { left: disc / 2 - 3 * 0.6 * line, top: bottom - 2 * token("space-1") - line };
    expect(css).toMatch(/\.slide-tile-level \{[^}]*bottom: calc\(-1 \* var\(--space-1\)\);/);
    const block = (selector: string): string =>
      new RegExp(`\\n${selector.replace(/\./g, "\\.")} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
    const top = /top: calc\(50% - (\d+)px\);/.exec(block(".slide-tile.is-building .on-slot"))?.[1];
    expect(top).toBeDefined();
    expect(block(".slide-tile.is-building .on-slot")).toContain("bottom: auto;");
    const badge = { top: disc / 2 - Number(top), size: 18 };
    expect(badge.top + badge.size).toBeLessThanOrEqual(timer.top);
    const plus = -token("space-1") + 2 * token("space-1") + line;
    expect(badge.top).toBeGreaterThanOrEqual(plus);
    expect(timer.left).toBeLessThan(badge.size - token("space-1"));
  });
});

describe("le tableau en grille d'icônes (ADR 0150)", () => {
  it("une case par organite ouvert, ni plus ni moins ; plus de lignes de sommaire", () => {
    const state = player();
    const markup = grid(state);
    expect(markup.match(/data-testid="table-(?!to-slide)[a-z]+"/g)).toHaveLength(
      cellSlots(state).length,
    );
    for (const id of ORGANELLE_IDS) {
      expect(markup.includes(`data-testid="table-${id}"`), id).toBe(
        cellSlots(state).some((slot) => slot.id === id),
      );
    }
    expect(markup).not.toContain("slide-table-row");
    expect(markup).not.toContain("slide-table-dots");
  });

  it("chaque case : le pictogramme, le niveau sur l'étiquette, le nom dessous", () => {
    const markup = tile(grid(player()), "mitochondrion");
    const name = translate("fr", "organelle.mitochondrion.name");
    expect(markup).toContain(`aria-label="${name}, niveau 4"`);
    expect(markup).toContain("organelle-glyph");
    expect(markup).toMatch(/class="slide-tile-level">4</);
    expect(markup).toContain(`>${name}<`);
  });

  it("un organite pas encore bâti le dit, sans niveau", () => {
    const state = player();
    const fresh = cellSlots(state).find((slot) => slot.level === 0);
    expect(fresh).toBeDefined();
    const markup = tile(grid(state), fresh?.id ?? "");
    expect(markup).toContain("à construire");
    expect(markup).not.toContain("slide-tile-level");
  });

  it("le chantier en cours : l'encre qui monte et le minuteur ; la file, au coin", () => {
    const rich = player(true);
    const id = cellSlots(rich).find((slot) => canStep(rich, slot.id))?.id;
    expect(id).toBeDefined();
    if (id === undefined) return;
    const type = rich.organelles[id] === 0 ? "build" : "upgrade";
    const first = applyOrder(rich, { type, organelle: id }, NOW);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const queued = applyOrder(first.state, { type: "upgrade", organelle: id }, NOW);
    expect(queued.ok).toBe(true);
    const state = queued.ok ? queued.state : first.state;
    const markup = tile(grid({ ...state, now: NOW + 1000 }), id);
    expect(markup).toMatch(/style="--done:0\.\d+"/);
    expect(markup).toContain('class="slide-tile-ink"');
    expect(markup).toMatch(/class="slide-tile-level">[^<]*\d/);
    expect(markup).not.toMatch(/class="slide-tile-level">\d+</);
    // La file au coin : son icône, puis « 1 », sans autre signe (G-60).
    expect(markup).toMatch(/class="slide-tile-queue"><svg[^>]*data-icon="queue"[\s\S]*?<\/svg>1</);
    expect(markup).toContain("1 en file");
    // Le nom lu, une phrase à trous par état (F-07) : le chantier, puis la file.
    expect(markup).toMatch(/aria-label="[^"]+, fini dans \d+[^",]+, 1 en file/);
  });

  it("un chantier se lit d'une seule unité, comme sur la lame (G-07) : 90 s, « 2 min »", () => {
    const base = player();
    const state: PlayerState = {
      ...base,
      construction: {
        organelle: "mitochondrion",
        toLevel: 5,
        endsAt: NOW + 90_000,
        durationMs: 90_000,
        helped: false,
      },
    };
    const markup = tile(grid(state), "mitochondrion");
    expect(markup).toContain(`class="slide-tile-level">${formatTimer(90_000, "fr")}<`);
    expect(formatTimer(90_000, "fr")).toMatch(/^2\smin$/);
  });

  it("ce qui peut monter maintenant porte la marque « + », et seulement cela", () => {
    for (const rich of [true, false]) {
      const state = player(rich);
      const markup = grid(state);
      for (const slot of cellSlots(state)) {
        const ready = canStep(state, slot.id);
        expect(tile(markup, slot.id).includes("slide-tile-ready"), slot.id).toBe(ready);
        expect(tile(markup, slot.id).includes("possible maintenant"), slot.id).toBe(ready);
      }
    }
    expect(grid(player(true))).toContain("slide-tile-ready");
    expect(grid(player(false))).not.toContain("slide-tile-ready");
  });

  it("la marque « + » est sombre sur l'or, et vient d'une clé de texte (G-56, F-07)", () => {
    const css = read("./SlideTable.css");
    // La règle propre à la marque, après celle qu'elle partage avec les autres pastilles.
    const ready = [...css.matchAll(/\.slide-tile-ready \{[^}]*\}/g)].at(-1)?.[0] ?? "";
    expect(ready).toContain("background: var(--gold)");
    expect(ready).toContain("color: var(--on-light)");
    const source = read("./SlideTable.tsx");
    expect(source).not.toMatch(/>\+</);
    expect(source).not.toMatch(/>\+\{/);
  });

  it("la case du noyau dit qu'elle ouvre le menu, s'il est ouvert, et sa touche (règle F-11)", () => {
    const state = player();
    const markup = renderToStaticMarkup(
      createElement(SlideTable, props(state, HOLD, menuTrigger(noop, false))),
    );
    expect(tile(markup, "nucleus")).toContain('aria-haspopup="menu"');
    expect(tile(markup, "nucleus")).toContain('aria-expanded="false"');
    expect(tile(markup, "nucleus")).toContain('aria-keyshortcuts="Shift+F10"');
    expect(tile(markup, "mitochondrion")).not.toContain("aria-haspopup");
  });

  it("« Voir la lame » en tête ; l'appui long n'est posé que sur la case du noyau", () => {
    const state = player();
    expect(grid(state)).toMatch(/<button[^>]*data-testid="table-to-slide"[^>]*>Voir la lame</);
    const tree = SlideTable(props(state, HOLD));
    const section = tree as ReactElement<{ children: ReactElement<{ children: unknown }>[] }>;
    const tiles = section.props.children[1]?.props.children as ReactElement<{
      hold: HoldHandlers | null;
    }>[];
    expect(tiles.length).toBe(cellSlots(state).length);
    for (const one of tiles) {
      expect(isValidElement(one)).toBe(true);
      expect(one.props.hold).toBe(one.key === "nucleus" ? HOLD : null);
    }
  });
});

describe("« Voir la lame » : le focus du clavier suit la vue (F-11)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("la lame s'ouvre, puis le focus va à son noyau dès qu'il est là", () => {
    class Focusable {
      focus(): void {
        said.push("focus");
      }
    }
    const said: string[] = [];
    const frames: (() => void)[] = [];
    let posed = false;
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
    vi.stubGlobal("document", {
      querySelectorAll: () => [],
      querySelector: (selector: string) => {
        said.push(selector);
        return posed ? new Focusable() : null;
      },
    });
    const view = SlideTable({ ...props(player()), onSlide: () => said.push("lame") });
    const back = walk(view).find(
      (one) => (one.props as { "data-testid"?: string })["data-testid"] === "table-to-slide",
    ) as ReactElement<{ readonly onClick: () => void }> | undefined;
    back?.props.onClick();
    frames.shift()?.();
    posed = true;
    frames.shift()?.();
    const nucleus = '[data-testid="slot-nucleus"]';
    expect(said).toEqual(["lame", nucleus, nucleus, "focus"]);
  });
});
