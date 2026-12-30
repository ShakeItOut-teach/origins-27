import { createElement, isValidElement } from "react";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CARDLESS_TUTORIALS, TUTORIALS, chapterDay, tutorialChapter } from "@o27/data";
import type { TutorialId } from "@o27/data";
import { newHeroes, starUpCost } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { LegendEntry } from "../game/facts";
import { translate } from "../game/text";
import { mountLive } from "../game/liveHooks.fixture";
import { tutorialText } from "../game/tutorial";
import { openSession } from "../game/tutorialRun";
import { elementTier } from "../game/unlock";
import { HelpButton } from "./HelpButton";
import { HelpFold } from "./HelpFold";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { HelpSheet } from "./HelpSheet";
import { HelpTutorialRow } from "./HelpTutorialRow";
import { growing, grown, rich } from "./heroGrowth.fixture";
import { propsOf, walk } from "./heldHooks.fixture";
import { ScreenLegend } from "./ScreenLegend";
import { BattleSheet as BattleOnDemand } from "./LazyBattleSheet";
import { OnDemand } from "./OnDemand";
import { Dialog } from "./Dialog";
import { HelpSheet as HelpOnDemand, LexiconSheet as LexiconOnDemand } from "./OnDemandViews";

const noted = vi.hoisted(() => [] as string[]);
vi.mock("../game/gestures", () => ({ noteGesture: (gesture: string) => noted.push(gesture) }));
vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

/** La page « Aide » telle qu'elle s'affiche : les questions, et les tutos par chapitre. */
const t = (key: Parameters<typeof translate>[1]) => translate("fr", key, false);
const noop = () => undefined;

const sheetProps = (tier: number, done: readonly TutorialId[]) => ({
  t,
  lang: "fr" as const,
  tier,
  state: growing({}, tier),
  memory: { done: new Set<TutorialId>(done), skipped: new Set<TutorialId>() },
  onStart: noop,
  onLexicon: noop,
  onClose: noop,
});

function page(tier: number, done: readonly TutorialId[]): string {
  return renderToStaticMarkup(createElement(HelpSheet, sheetProps(tier, done)));
}

describe("la page « Aide »", () => {
  it("les questions du palier, fermées : la réponse ne s'affiche qu'au toucher", () => {
    const html = page(1, []);
    expect(html).toContain('data-testid="faq-Offline"');
    expect(html).toContain('data-testid="faq-Off"');
    expect(html).not.toContain('data-testid="faq-Full"');
    expect(html).not.toMatch(/aria-controls="(?:faq|help)-/);
    expect(html).not.toContain('data-testid="faq-answer-');
    expect(html).toContain('aria-expanded="false"');
  });

  it("un tuto fait se rejoue, un tuto à faire se commence", () => {
    const html = page(1, ["Harvest"]);
    expect(html).toContain('data-testid="help-go-Harvest"');
    expect(html).toContain(`>${t("help.replay")}</button>`);
    expect(html).toContain('data-testid="help-go-Build"');
    expect(html).toContain(`>${t("help.start")}</button>`);
  });

  it("un tuto sans carte garde son explication, à un toucher ; à faire, il n'en dit rien (ADR 0176)", () => {
    const html = page(6, ["Chest", "Harvest"]);
    expect(html).toContain('data-testid="help-tuto-Chest"');
    for (const id of ["Harvest", "Spy", "Report"]) {
      expect(html).not.toContain(`data-testid="help-tuto-${id}"`);
    }
    for (const id of CARDLESS_TUTORIALS) {
      const row = mountLive(HelpTutorialRow, { tutorial: { id, done: true }, t, onStart: noop });
      const shown = (): string => renderToStaticMarkup(row.tree() as ReactNode);
      expect(shown()).toContain('aria-expanded="false"');
      noted.length = 0;
      propsOf(row.tree(), HelpFold)?.onToggle();
      const said = createElement("p", null, tutorialText(t(`tuto.${id}.know`), t));
      expect(shown()).toContain(renderToStaticMarkup(said));
      expect(shown()).toContain(`aria-expanded="true" aria-controls="help-know-${id}"`);
      expect(noted).toEqual(["tutoReread"]);
      propsOf(row.tree(), HelpFold)?.onToggle();
      expect(shown()).not.toContain('data-testid="help-know-');
      expect(noted).toHaveLength(1);
    }
  });

  it("l'aide dit fait et déplié par des icônes au trait (G-03)", () => {
    const row = (id: TutorialId, done: boolean): string =>
      renderToStaticMarkup(
        createElement(HelpTutorialRow, { tutorial: { id, done }, t, onStart: noop }),
      );
    const icons = (html: string): string[] =>
      [...html.matchAll(/data-icon="(\w+)"/g)].map(([, name]) => name ?? "");
    expect(icons(row("Harvest", true))).toEqual(["done"]);
    expect(icons(row("Harvest", false))).toEqual([]);
    expect(icons(row("Spy", true))).toEqual(["done", "unfold"]);
    expect(row("Harvest", true)).toContain(`role="img" aria-label="${t("help.done")}"`);
    expect(row("Harvest", false)).toContain(`role="img" aria-label="${t("help.notDone")}"`);
    const html = page(6, ["Chest"]);
    expect(html).toMatch(
      /data-testid="faq-Offline"><span>[^<]*<\/span><svg[^>]*data-icon="unfold"/,
    );
    expect(html.replaceAll(/<[^>]*>/g, " ")).not.toMatch(/[✓−+→]/u);
  });

  it("le lien vers les mots du jeu porte le chevron au trait (G-03)", () => {
    const sheet = HelpSheet(sheetProps(6, []));
    const words = walk(sheet).find(({ key }) => key === "Words");
    if (words === undefined) throw new Error("la question des mots du jeu manque");
    const row = mountLive(words.type as (props: unknown) => unknown, words.props);
    propsOf(row.tree(), HelpFold)?.onToggle();
    const html = renderToStaticMarkup(row.tree() as ReactNode);
    expect(html).toContain('data-icon="next"');
    expect(html).not.toContain("→");
  });

  it("un chapitre à venir ne dit que son numéro et sa date, jamais son nom ni ses tutos", () => {
    const html = page(1, []);
    expect(html).not.toContain(t("chapter.2.name"));
    expect(html).not.toContain('data-testid="help-go-Mutate"');
    expect(html).toContain(t("help.opensPlaying"));
    expect(html).toContain(`s’ouvre au jour ${String(chapterDay(6))}`);
  });
});

describe("l'aide, chargée à son ouverture (F-15)", () => {
  it("sa panne se ferme comme la fiche (F-05, F-12)", () => {
    const props = sheetProps(1, []);
    const node = HelpOnDemand(props) as ReactElement<Parameters<typeof OnDemand>[0]>;
    expect(node.props.sheet).toBe(true);
    expect(node.props.onDismiss).toBe(props.onClose);
  });

  it("pendant l'attente, l'aide, les mots et le rapport de combat se voient et se ferment", () => {
    const closed = vi.fn();
    const help = { ...sheetProps(1, []), onClose: closed };
    const report: Report = {
      ...{ at: 0, kind: "hunt", won: true, who: "", troops: 0, lost: 0 },
      ...{ sugar: 0, bricks: 0, proteins: 0 },
    };
    const fight = { state: help.state, lang: "fr" as const, report, known: true, onClose: closed };
    for (const asked of [
      HelpOnDemand(help),
      LexiconOnDemand({ lang: "fr", onClose: closed, onChoose: noop }),
      BattleOnDemand(fight),
    ]) {
      closed.mockClear();
      vi.stubGlobal("window", new EventTarget());
      const { props } = asked as ReactElement<Parameters<typeof OnDemand>[0]>;
      const waiting = mountLive(OnDemand, props).tree() as ReactElement<
        ComponentProps<typeof Dialog>
      >;
      vi.unstubAllGlobals();
      expect(waiting.type).toBe(Dialog);
      expect(waiting.props.testId).toBe("on-demand-wait");
      waiting.props.close?.onClose();
      expect(closed).toHaveBeenCalledOnce();
    }
  });
});

describe("le « ? »", () => {
  const bouee = (done: readonly TutorialId[]) =>
    renderToStaticMarkup(
      createElement(HelpButton, {
        lang: "fr",
        help: {
          tier: 1,
          session: openSession({ done: new Set(done), skipped: new Set<TutorialId>() }, 0),
        },
        onOpen: noop,
      }),
    );

  it("porte le nombre de tutos à faire, et le dit à voix haute", () => {
    const opened = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) <= 1).length;
    const html = bouee([]);
    expect(html).toContain('data-testid="help-badge"');
    expect(html).toContain(`>${String(opened)}</span>`);
    expect(html).toContain("aria-label=");
  });

  it("sans tuto à faire, pas de pastille", () => {
    const html = bouee(TUTORIALS.map((tutorial) => tutorial.id));
    expect(html).not.toContain('data-testid="help-badge"');
  });
});

describe("le « ? » de l'en-tête", () => {
  type Node = ReactElement<{ children?: unknown; entries?: () => LegendEntry[] }>;
  const named = (tier: number, state: PlayerState): LegendEntry[] => {
    const sheet = HelpSheet({
      t,
      lang: "fr",
      ...{ tier, state },
      memory: { done: new Set<TutorialId>(), skipped: new Set<TutorialId>() },
      onStart: noop,
      onLexicon: noop,
      onClose: noop,
    }) as Node;
    const kids = [sheet.props.children].flat<unknown[]>();
    const headerLegend = kids.find(
      (kid): kid is Node => isValidElement(kid) && kid.type === ScreenLegend,
    );
    return headerLegend?.props.entries?.() ?? [];
  };
  const legend = (tier: number, state = growing({}, tier)): string[] =>
    named(tier, state).map((entry) => entry.id);
  const tierOf = elementTier;
  /** La largeur de l'écran, lue par la légende à son ouverture. */
  const screen = (wide: boolean): void => {
    vi.stubGlobal("matchMedia", () => ({ matches: wide }));
  };
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("nomme le jour et chaque compteur que l'en-tête montre, rien de plus (G-60, F-03)", () => {
    const first = legend(0);
    expect(first).toHaveLength(2);
    const bricks = legend(tierOf("bricksCounter"));
    expect(bricks.length).toBeGreaterThan(first.length);
    const top = Math.max(
      ...(["bricksCounter", "hunt", "energy", "ranking", "heroGrowth"] as const).map(tierOf),
    );
    screen(true);
    const price = starUpCost("heros-limule", grown(1));
    if (price === null) throw new Error("une étoile attendue");
    const ready = rich("heros-limule", grown(1), price.cells, price.amber);
    const all = legend(top, { ...ready, tier: top });
    expect(all).toEqual([
      ...["day", "sugar", "bricks", "proteins", "energy", "power"],
      ...["amber", "star"],
    ]);
    expect(new Set(all).size).toBe(all.length);
    // Chaque compteur attend son palier, comme dans l'en-tête.
    expect(legend(tierOf("energy") - 1)).not.toContain("energy");
    expect(legend(tierOf("ranking") - 1)).not.toContain("power");
    const early = tierOf("heroGrowth") - 1;
    expect(legend(early, growing({ amber: 40 }, early))).not.toContain("amber");
  });

  it("la légende de l'en-tête suit ce que montre la languette (G-60)", () => {
    screen(false);
    const hero = "heros-limule";
    const price = starUpCost(hero, grown(1));
    if (price === null) throw new Error("une étoile attendue");
    const { tier } = growing({});
    const last = (state: PlayerState): LegendEntry[] => {
      const all = named(tier, state);
      return all.slice(all.findIndex((entry) => entry.id === "energy") + 1);
    };
    const ids = (state: PlayerState): string[] => last(state).map((entry) => entry.id);
    expect(ids(growing({ owned: {}, cells: newHeroes().cells, amber: 0 }))).toEqual([]);
    const near = last(rich(hero, grown(1), price.cells - 3, 64));
    expect(near.map((entry) => entry.id)).toEqual(["amber", "purse-cells"]);
    const mark = `${String(price.cells - 3)}/${String(price.cells)}`;
    expect(near[1]).toMatchObject({ mark, text: t("legend.heroCells"), look: "legend-count" });
    expect(ids(rich(hero, grown(1), price.cells, price.amber))).toEqual(["amber", "star"]);
    expect(ids(rich(hero, grown(1), price.cells, price.amber - 1))).toEqual(["amber"]);
  });

  it("un long compte d'essences élargit la colonne des signes, sans couvrir le texte", () => {
    const css = readSheet("../ui/Facts.css");
    const list = ".legend-list:has(.legend-count)";
    expect(ruleOf(css, list)).toContain("grid-template-columns: minmax(32px, max-content) 1fr");
    expect(ruleOf(css, `${list} li`)).toContain("grid-template-columns: subgrid");
  });

  it("au téléphone, l'en-tête cache la puissance : sa légende ne la nomme pas (G-60)", () => {
    screen(false);
    expect(legend(tierOf("ranking"))).not.toContain("power");
    screen(true);
    expect(legend(tierOf("ranking"))).toContain("power");
  });
});
