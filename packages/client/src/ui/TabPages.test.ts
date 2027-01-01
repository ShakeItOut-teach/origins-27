import { applyOrder, createPlayer } from "@o27/core";
import type { Alliance, PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, RANKING_IDS } from "@o27/data";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ALLIANCE_ICONS, CONTEST_ICONS, RANKING_ICONS, TAB_ICONS } from "../game/pageIcons";
import { ALLIANCE_PARTS } from "../game/tabs";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { EdgeTabs } from "./EdgeTabs";
import { walk } from "./heldHooks.fixture";
import type * as OnDemandNow from "./OnDemandViews";
import { PageTabs } from "./PageTabs";
import { TabPages } from "./TabPages";

vi.mock("./OnDemandViews", async (original) => {
  const { RankingSheet } = await import("./RankingSheet");
  const HeroesView = ({ isHeld }: { readonly isHeld: boolean }) => (isHeld ? "retenu" : "libre");
  return { ...(await original<typeof OnDemandNow>()), RankingSheet, HeroesView };
});

const { readFileSync } = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

function valueOf(file: string, selector: string, property: string): string | undefined {
  const css = readFileSync(new URL(file, import.meta.url), "utf8");
  const start = css.indexOf(`${selector} {`);
  const rule = css.slice(start, css.indexOf("}", start));
  return new RegExp(`\\n  ${property}: ([^;]+);`).exec(rule)?.[1];
}

const NOW = Date.UTC(2026, 11, 23, 12, 0);
const base = createPlayer(7, NOW - 86_400_000, NOW);
const alliance: Alliance = {
  banner: "aby",
  freeUntil: 0,
  points: 0,
  credits: 0,
  day: 0,
  donations: 0,
  donationCredits: 0,
  helped: 0,
  gift: false,
  tech: Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, 0])) as Alliance["tech"],
  recommended: null,
  syncedAt: 0,
};
const noop = (): void => undefined;

function page(
  place: Place,
  tier: number,
  options: {
    readonly member?: boolean;
    readonly lang?: Lang;
    readonly pending?: boolean;
    readonly announcing?: boolean;
  } = {},
): string {
  const { member = false, lang = "fr", pending = false, announcing = false } = options;
  const state: PlayerState = { ...base, tier, alliance: member ? alliance : null };
  return renderToStaticMarkup(
    createElement(TabPages, {
      state,
      lang,
      place,
      isNew: () => true,
      waiting: { apex: { count: 1, tone: "reward" }, reports: { count: 4, tone: "alert" } },
      onRubric: noop,
      onScene: noop,
      news: { pending },
      announcing,
      community: null,
      feeds: { news: "fil", chat: "discussion" },
      incoming: null,
      onOrder: () => true,
      send: (order) => applyOrder(state, order, state.now),
      onOpenStore: noop,
      onChests: noop,
      onOpenOrganelle: noop,
      stock: null,
      arrival: null,
    }),
  );
}

const names = (html: string): string[] =>
  [...html.matchAll(/data-testid="rubric-([a-z]+)"/g)].flatMap((found) => found[1] ?? []);

interface Marked {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

describe("les pages d'un onglet, en une seule rangée (ADR 0172)", () => {
  it("Saison : ses pages ouvertes, la page lue choisie, ce qui attend dit à voix haute", () => {
    const html = page({ tab: "season", rubric: "power" }, 12);
    expect(names(html)).toEqual(["power", "apex", "gazette", "species", "contest", "museum"]);
    expect(html).toMatch(/aria-selected="true"[^>]*data-testid="rubric-power"/);
    expect(html).toContain('aria-label="APEX, 1 à prendre"');
    expect(html.match(/data-testid="page-tabs"/g)).toHaveLength(1);
  });

  it("la rangée des pages reste fixe sous l'en-tête (ADR 0130)", () => {
    expect(valueOf("./PageTabs.css", ".page-tabs", "position")).toBe("sticky");
    const place = valueOf("./Counters.css", ".page:has(.counters)", "padding-top");
    expect(place).toBeDefined();
    expect(valueOf("./PageTabs.css", ".page-tabs", "top")).toBe(place);
  });

  it("rien d'un palier à venir dans la rangée", () => {
    expect(names(page({ tab: "season", rubric: "power" }, 7))).toEqual(["power", "contest"]);
  });

  it("une page seule, ou une page qu'un organite ouvre, n'a pas de rangée", () => {
    expect(names(page({ tab: "map", rubric: "calendar" }, 12))).toEqual([]);
    expect(names(page({ tab: "stories", rubric: "reports" }, 5))).toHaveLength(3);
  });

  it("un combat, un bilan ou une annonce qui attend retient la page des coffres (G-18)", () => {
    const chests: Place = { tab: "cell", rubric: "chests" };
    expect(page(chests, 12)).toContain("libre");
    expect(page(chests, 12, { pending: true })).toContain("retenu");
    expect(page(chests, 12, { announcing: true })).toContain("retenu");
  });

  it("toucher une page la demande", () => {
    const asked: string[] = [];
    const row = PageTabs({
      lang: "fr",
      label: "Saison",
      tabs: [
        { id: "power", name: "Puissance", testId: "rubric-power" },
        { id: "apex", name: "APEX", testId: "rubric-apex" },
      ],
      current: "power",
      onPick: (rubric) => asked.push(rubric),
    });
    (walk(row) as ReactElement<Marked>[])
      .find((one) => one.props["data-testid"] === "rubric-apex")
      ?.props.onClick?.();
    expect(asked).toEqual(["apex"]);
  });
});

describe("les icônes du bord droit (ADR 0172)", () => {
  it("l'alliance : ses six pages au bord, le nom de l'ouverte en titre", () => {
    const html = page({ tab: "alliance", rubric: "chat" }, 12, { member: true });
    expect(names(html)).toEqual([...ALLIANCE_PARTS]);
    expect(html).not.toContain('data-testid="page-tabs"');
    expect(html).toMatch(/data-testid="edge-title">Discussion</);
  });

  it("les icônes du bord droit sont des boutons icônes (G-10)", () => {
    const html = page({ tab: "alliance", rubric: "chat" }, 12, { member: true });
    for (const id of ALLIANCE_PARTS) {
      expect(html).toMatch(
        new RegExp(`class="glyph-button edge-tab[^>]*data-testid="rubric-${id}"`),
      );
    }
    expect(html).not.toContain("aria-orientation");
  });

  it("les six classements au bord, en français et en anglais, chacun nommé à voix haute", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = page({ tab: "season", rubric: "power" }, 12, { lang });
      for (const id of RANKING_IDS) {
        const name = translate(lang, `ranking.${id}`);
        expect(html).toMatch(new RegExp(`aria-label="${name}"[^>]*data-testid="ranking-${id}"`));
      }
      expect(html).toContain(`data-testid="edge-title">${translate(lang, "ranking.power")}<`);
    }
  });

  it("Duels ne porte pas l'icône de l'attaque (G-04)", () => {
    const html = page({ tab: "season", rubric: "power" }, 12);
    expect(html).toMatch(/data-testid="ranking-duel"[^>]*><svg[^>]*data-icon="clash"/);
  });

  it("la page des classements porte le même nom dans la rangée et en titre", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = page({ tab: "season", rubric: "power" }, 12, { lang });
      const title = /data-testid="page-title">([^<]+)</.exec(html)?.[1];
      expect(title).toBeDefined();
      expect(html).toMatch(
        new RegExp(`aria-label="${title ?? ""}"[^>]*data-testid="rubric-power"`),
      );
    }
  });

  it("la ligue ouvre la page, puis le nom du classement ouvert, juste au-dessus de sa liste (ADR 0263)", () => {
    const html = page({ tab: "season", rubric: "power" }, 12);
    const order = ["league", "edge-title", "ranking-list"].map((id) =>
      html.indexOf(`data-testid="${id}"`),
    );
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((one, other) => one - other));
  });

  it("dans un même groupe, deux pages n'ont jamais la même icône", () => {
    for (const group of [TAB_ICONS, ALLIANCE_ICONS, RANKING_ICONS]) {
      const icons = Object.values(group);
      expect(new Set(icons).size).toBe(icons.length);
    }
  });

  it("un concours n'a jamais l'icône d'un autre classement (G-04)", () => {
    const icons = Object.values({ ...RANKING_ICONS, ...CONTEST_ICONS });
    expect(new Set(icons).size).toBe(icons.length);
  });

  it("ce qui attend se dit et se voit sur l'icône", () => {
    const html = renderToStaticMarkup(
      createElement(EdgeTabs<"help">, {
        lang: "fr",
        label: "Alliance",
        tabs: [
          {
            id: "help",
            icon: "ally",
            name: "Entraide",
            testId: "rubric-help",
            waiting: { count: 2, tone: "alert" },
          },
        ],
        current: "help",
        onPick: noop,
        children: "page",
      }),
    );
    expect(html).toContain('aria-label="Entraide, 2 en attente"');
    expect(html).toMatch(/>2<\/span>/);
  });
});
