import { ranking, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import type { RankingId } from "@o27/data";
import { createElement } from "react";
import type { ComponentProps } from "react";
import type * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { humanCard } from "../game/human.fixture";
import { allied } from "../game/neighbours.fixture";
import { EdgeTabs } from "./EdgeTabs";
import { forgetHooks, propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { heldLegend } from "./legend.fixture";
import { PlayerSheet } from "./PlayerSheet";
import { RankingSheet } from "./RankingSheet";
import { RankLegend } from "./RankLegend";
import { RankLine } from "./RankLine";

const noted = vi.hoisted(() => vi.fn());
const asked = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));
vi.mock("../game/useLegend", () => ({
  useLegend: (...about: unknown[]) => {
    asked(...about);
    return heldLegend(false);
  },
}));

vi.mock("react", async (original) => {
  const { heldHooks } = await import("./heldHooks.fixture");
  return { ...(await original<typeof React>()), useState: heldHooks.useState };
});
const trail = vi.hoisted(() => vi.fn());
vi.mock("../game/useBackKey", () => ({ useBackKey: vi.fn(), useBackTrail: trail }));

const card = {
  ...humanCard(503),
  scores: { ...humanCard(503).scores, power: 9_000_000 },
  portrait: { figure: "heros-megalodon", water: "cobalt", outline: "cilia" } as const,
};
const state: PlayerState = withCrowd({ ...allied(), tier: 7 }, { cards: [card] });

const props: ComponentProps<typeof RankingSheet> = {
  state,
  lang: "fr",
  onClose: () => undefined,
};

type LineProps = ComponentProps<typeof RankLine>;
const row = (more: Partial<LineProps>): LineProps => {
  const [first] = ranking(state, "power").rows;
  if (first === undefined) throw new Error("un classement attendu");
  return {
    state,
    lang: "fr",
    row: first,
    gap: false,
    started: true,
    onOpen: () => undefined,
    ...more,
  };
};
const drawn = (more: Partial<LineProps> = {}): string => {
  forgetHooks();
  return renderToStaticMarkup(createElement(RankLine, row(more)));
};

beforeEach(() => {
  forgetHooks();
  noted.mockClear();
});

describe("toucher un nom au classement (ADR 0187, ADR 0193)", () => {
  it("ouvre la fiche de ce joueur, compte le geste ; la croix la ferme", () => {
    expect(propsOf(renderHeld(RankingSheet, props), PlayerSheet)).toBeNull();
    const line = propsOf(renderHeld(RankingSheet, props), RankLine);
    expect(line?.row.name).toBe("Ragophe");
    const button = walk(RankLine(line ?? row({}))).find(({ type }) => type === "button");
    (button?.props as { onClick: () => void }).onClick();
    expect(noted.mock.calls).toEqual([["playerOpen"]]);
    const opened = propsOf(renderHeld(RankingSheet, props), PlayerSheet);
    expect(opened).toMatchObject({ slot: 503, lang: "fr" });
    opened?.onClose();
    expect(propsOf(renderHeld(RankingSheet, props), PlayerSheet)).toBeNull();
  });

  it("sans aucun point, personne n'a de rang ; au premier point, les rangs reviennent (ADR 0263)", () => {
    expect(ranking(state, "power").rows[0]?.score).toBeGreaterThan(0);
    expect(drawn()).toContain('<span class="rank-place">1</span>');
    expect(drawn({ started: false })).toContain('<span class="rank-place">–</span>');
  });

  it("la page ouverte décide : son « ? », et le tiret tant que personne n'a de point (ADR 0263)", () => {
    for (const id of RANKING_IDS) {
      propsOf(renderHeld(RankingSheet, props), EdgeTabs<RankingId>)?.onPick(id);
      const page = renderHeld(RankingSheet, props);
      expect(propsOf(page, RankLegend)?.category).toBe(id);
      const best = ranking(state, id).rows[0]?.score ?? 0;
      expect(propsOf(page, RankLine)?.started).toBe(best > 0);
      expect(asked).toHaveBeenLastCalledWith("legendRanking", id);
      const { rows, mine } = ranking(state, id);
      const said = walk(page).find(
        ({ props: one }) => (one as { "data-testid"?: string })["data-testid"] === "ranking-mine",
      )?.props.children;
      expect(said).toBe(
        best > 0
          ? `n° ${String(mine.rank)} sur ${String(rows.length)}`
          : "Personne n’a encore de point.",
      );
    }
    expect(ranking(state, "duel").rows[0]?.score).toBe(0);
  });

  it("les catégories se remontent par le retour du téléphone (ADR 0269)", () => {
    propsOf(renderHeld(RankingSheet, props), EdgeTabs<RankingId>)?.onPick("loot");
    renderHeld(RankingSheet, props);
    expect(trail).toHaveBeenLastCalledWith("loot", expect.any(Function), { tabs: "ranking" });
  });

  it("le « ? » du classement et son panneau s'appellent par ce qu'ils disent : les points", () => {
    const aside = propsOf(renderHeld(RankingSheet, props), EdgeTabs<RankingId>)?.aside;
    const name = 'aria-label="Ce qui donne des points"';
    expect(renderToStaticMarkup(createElement("div", null, aside))).toContain(name);
    const legend = heldLegend(true);
    expect(
      renderToStaticMarkup(
        createElement(RankLegend, { state, lang: "fr", category: "cell", legend }),
      ),
    ).toContain(name);
  });

  it("chaque ligne porte le portrait et le nom de qui elle classe", () => {
    const html = drawn();
    expect(html).toMatch(/<li data-rank="1"><button type="button"/);
    expect(html).toContain("/portrait/petit/heros-megalodon.webp");
    expect(html).toMatch(/Ragophe<\/span>/);
  });

  it("un robot s'y lit par son numéro, dans la langue du joueur", () => {
    const robot = ranking(state, "power").rows.find(({ human, me }) => !human && !me);
    if (robot === undefined) throw new Error("un robot attendu");
    const n = String(robot.slot + 1);
    expect(drawn({ row: robot })).toContain(`Spécimen\u00A0${n}</span>`);
    expect(drawn({ row: robot, lang: "en" })).toContain(`Specimen\u00A0${n}</span>`);
  });

  it("la ligne du joueur montre son portrait et ne se touche pas", () => {
    const headed = { ...state, portrait: card.portrait };
    const { mine } = ranking(headed, "power");
    const html = drawn({ state: headed, row: mine });
    expect(html).toContain('data-testid="ranking-me"');
    expect(html).toContain("/portrait/petit/heros-megalodon.webp");
    expect(html).toContain("Votre cellule");
    expect(html).not.toContain("<button");
  });
});
