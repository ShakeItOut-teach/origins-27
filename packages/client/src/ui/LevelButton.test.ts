import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { levelView } from "../game/levelButton";
import type { LevelOrder } from "../game/levelButton";
import { APEX_RACE_PLACE } from "../game/landRank";
import type { Lang } from "../game/text";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { CostLine } from "./CostLine";
import { LevelButton, LevelProgress } from "./LevelButton";

const ways = vi.hoisted(() => ({ open: vi.fn(), go: vi.fn(), further: vi.fn() }));
vi.mock("../game/organelleOpener", () => ({ useOpenOrganelle: () => ways.open }));
vi.mock("../game/levelWays", () => ({
  useLevelPaths: () => ({ go: ways.go, further: ways.further }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

const NOW = 1_800_000_000_000;

function player(more: Partial<PlayerState> = {}, amount = 90_000): PlayerState {
  const base = createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 12, mitochondrion: 11, ribosome: 11 },
    resources: { sugar: amount * MICRO, bricks: amount * MICRO, proteins: amount * MICRO },
    ...more,
  };
}

const at = (state: PlayerState, levels: Partial<Record<OrganelleId, number>>): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, ...levels },
});

function propsOf(state: PlayerState, id: OrganelleId, lang: Lang = "fr") {
  const { step } = levelView(state, id);
  if (step === null) throw new Error("rien à montrer");
  return { state, lang, step, onAct: vi.fn<(order: LevelOrder) => void>() };
}

const draw = (state: PlayerState, id: OrganelleId, lang: Lang = "fr", enter = false): string =>
  renderToStaticMarkup(createElement(LevelButton, { ...propsOf(state, id, lang), enter }));

const words = (html: string): string =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

interface Touched {
  readonly onClick: (event: { readonly detail: number }) => void;
}

function button(props: Parameters<typeof LevelButton>[0]): Touched {
  let node = LevelButton(props) as ReactElement;
  while (typeof node.type === "function")
    node = (node.type as (given: unknown) => ReactElement)(node.props);
  if (!isValidElement<Touched>(node) || node.type !== "button") throw new Error("pas de bouton");
  return node.props;
}

describe("le bouton de niveau", () => {
  it("dit le geste, le prix et la durée dans un seul bouton", () => {
    const html = draw(player(), "mitochondrion");
    expect(html).toMatch(/^<button[^>]*data-testid="sheet-action"/);
    expect(html).toMatch(/<\/button>$/);
    expect(html).toContain('data-icon="levelUp"');
    expect(words(html)).toMatch(/^Améliorer/);
    for (const id of ["sheet-cost-sugar", "sheet-cost-bricks", "sheet-cost-time"])
      expect(html).toContain(`data-testid="${id}"`);
    expect(html).not.toContain("sheet-cost-proteins");
    expect(html).not.toContain("disabled");
    expect(words(draw(player(), "mitochondrion", "en"))).toMatch(/^Upgrade/);
  });

  it("abrège un grand prix à l'écran et le dit en entier à voix haute", () => {
    const html = draw(
      at(player({}, 9_000_000), { nucleus: 18, mitochondrion: 17 }),
      "mitochondrion",
    );
    expect(html).toMatch(/aria-label="Lipides\s:\s7\s553"/u);
    const dear = draw(at(player({}, 9_000_000), { nucleus: 18, nursery: 16 }), "nursery");
    expect(dear).toMatch(/aria-label="Lipides\s:\s95\s\d{3}"[^>]*data-testid="sheet-cost-bricks"/u);
    expect(words(dear)).toMatch(/95,\dk/);
  });

  it("un toucher donne l'ordre ; le second d'un double toucher ne met rien de plus en file", () => {
    const props = propsOf(player(), "mitochondrion");
    const touched = button(props);
    touched.onClick({ detail: 1 });
    touched.onClick({ detail: 2 });
    expect(props.onAct.mock.calls).toEqual([[{ type: "upgrade", organelle: "mitochondrion" }]]);
    touched.onClick({ detail: 0 });
    expect(props.onAct).toHaveBeenCalledTimes(2);
  });

  it("trop cher : éteint, le prix qui manque en corail, ce qui manque et l'attente à la place de la durée", () => {
    const poor = {
      ...player(),
      resources: { sugar: 90_000 * MICRO, bricks: 5 * MICRO, proteins: 0 },
    };
    const html = draw(poor, "mitochondrion");
    expect(html).toMatch(/^<button[^>]*disabled=""/);
    expect(html).toContain("Il manque");
    expect(html).toMatch(/class="level-figure is-missing"[^>]*data-testid="sheet-cost-bricks"/);
    expect(html).toMatch(/class="level-figure "[^>]*data-testid="sheet-cost-sugar"/);
    const brief = html.slice(html.indexOf('data-testid="missing-brief"'));
    expect(brief).toContain('data-testid="missing-bricks"');
    expect(brief).toContain('data-testid="missing-wait"');
    expect(brief).not.toContain("missing-sugar");
    expect(html).not.toContain("sheet-cost-time");
  });

  it("seuls des organites manquent : éteint, sans un « Il manque » que rien ne suit", () => {
    const html = draw(at(player(), { ribosome: 2 }), "nucleus");
    expect(html).toMatch(/^<button[^>]*disabled=""/);
    expect(html).not.toContain("Il manque");
    expect(html).toContain("sheet-cost-time");
  });

  it("Entrée ne le vise que si la fiche le demande", () => {
    expect(draw(player(), "mitochondrion", "fr", true)).toContain("data-enter");
    expect(draw(player(), "mitochondrion")).not.toContain("data-enter");
  });

  it("le Noyau trop bas : le même bouton mène au Noyau", () => {
    const state = at(player(), { nucleus: 11 });
    const html = draw(state, "mitochondrion");
    expect(html).toContain('data-testid="sheet-open-nucleus"');
    expect(html).toContain('data-icon="lock"');
    expect(words(html)).toBe("Améliorer Noyau 12 d’abord");
    expect(words(draw(state, "mitochondrion", "en"))).toBe("Upgrade Nucleus 12 first");
    button(propsOf(state, "mitochondrion")).onClick({ detail: 1 });
    expect(ways.open).toHaveBeenCalledWith("nucleus");
  });

  it("au plus haut niveau, sous la mer : le même bouton mène à la course à l'APEX", () => {
    const top = BALANCE.higherRanks.maxLevel;
    const state = at(player({ tier: BALANCE.apex.tier }), { nucleus: top, ribosome: top });
    expect(words(draw(state, "ribosome"))).toBe("Améliorer Terre ferme d’abord");
    button(propsOf(state, "ribosome")).onClick({ detail: 1 });
    expect(ways.go).toHaveBeenCalledWith(APEX_RACE_PLACE);
  });

  it("rien au-dessus : « Niveau maximum », qui n'est pas un bouton", () => {
    const top = BALANCE.higherRanks.maxLevel;
    const html = draw(
      at(player({ tier: BALANCE.apex.tier - 1 }), { nucleus: top, ribosome: top }),
      "ribosome",
    );
    expect(html).toMatch(/^<p[^>]*data-testid="sheet-maxed"/);
    expect(html).toContain('data-icon="done"');
    expect(words(html)).toBe("Niveau maximum");
  });
});

describe("le chantier de l'organite, à la place du bouton", () => {
  const progress = (lang: Lang): string =>
    renderToStaticMarkup(
      createElement(LevelProgress, {
        running: { toLevel: 5, endsAt: NOW + 24 * 60_000, done: 0.25 },
        ...{ now: NOW, lang },
      }),
    );

  it("dit vers quel niveau, le temps qui reste et l'heure de fin", () => {
    const html = progress("fr");
    expect(words(html)).toMatch(/^Vers le niveau 5 24 min \d\d:\d\d$/);
    expect(html).toContain('aria-label="Chantier en cours, encore 24 min"');
    expect(html).toMatch(/aria-label="Fin vers \d\d:\d\d"/);
    expect(html).toContain("width:25%");
    expect(html).not.toContain("<button");
    expect(words(progress("en"))).toMatch(/^To level 5 24 min/);
  });
});

describe("la forme du bouton de niveau", () => {
  const css = readSheet("../ui/LevelButton.css");

  it("toujours la hauteur d'un doigt, sur toute la largeur de la tête", () => {
    expect(ruleOf(css, ".level-button")).toContain("min-height: var(--touch)");
    expect(ruleOf(css, ".level-button")).toContain("width: 100%");
    expect(ruleOf(css, ".sheet-head > .level-button")).toContain("grid-column: 1 / span 3");
  });
});

describe("une ligne de prix", () => {
  const cost = { sugar: 40 * MICRO, bricks: 20 * MICRO, proteins: 0 };

  it("par défaut, toutes les ressources ; sans les gratuites si on le demande", () => {
    const line = (paidOnly: boolean) =>
      renderToStaticMarkup(
        createElement(CostLine, { state: player(), cost, lang: "fr", testId: "price", paidOnly }),
      );
    expect(line(false).match(/data-testid="price-/g)?.length).toBe(3);
    expect(line(true).match(/data-testid="price-/g)?.length).toBe(2);
    expect(line(true)).not.toContain("price-proteins");
  });
});
