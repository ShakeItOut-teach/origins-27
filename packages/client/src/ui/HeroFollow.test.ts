import { applyOrder, newHeroes } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { createElement } from "react";
import type * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fighter } from "../game/essences.fixture";
import { collectionLegend } from "../game/heroFacts";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import { rarityOf } from "../game/heroView";
import { neverRefused } from "../game/orderQueue";
import type { ListenRefusals } from "../game/orderQueue";
import { OrderRefusals } from "../game/orderRefusals";
import { FightEssences } from "./FightEssences";
import { FollowLine } from "./FollowLine";
import { HeroCollection } from "./HeroCollection";
import { HeroFollow } from "./HeroFollow";
import { HeroOverview } from "./HeroOverview";
import { HeroSheet } from "./HeroSheet";
import { HeroesView } from "./HeroesView";
import { propsOf, walk } from "./heldHooks.fixture";
import { grown, spy } from "./heroGrowth.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const HERO: HeroId = "heros-mosasaure";
const OTHER: HeroId = "heros-ichtyosaure";
const MYTHIC: HeroId = "heros-megalodon";
const nothing = (): void => undefined;
const having = (heroes: Partial<Heroes> = {}): { readonly heroes: Partial<Heroes> } => ({
  heroes: { owned: { [HERO]: grown(4, 1) }, ...heroes },
});
const full = having({ cells: { ...newHeroes().cells, [HERO]: 9999 } });

type Node = ReactElement<{
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
  readonly ref?: { current: unknown };
  readonly children?: unknown;
}>;
const held = OrderRefusals as unknown as { _currentValue: ListenRefusals };

afterEach(() => {
  held._currentValue = neverRefused;
  vi.unstubAllGlobals();
});

const watched = (focused: unknown[], shown: unknown[] = []) => {
  const refs = new Set<{ current: unknown }>();
  return (tree: unknown): void => {
    for (const ref of refs) ref.current = null;
    for (const { props } of walk(tree) as Node[]) {
      if (props.ref === undefined) continue;
      refs.add(props.ref);
      const id = props["data-testid"];
      props.ref.current = {
        focus: () => focused.push(id),
        scrollIntoView: (how: unknown) => shown.push([id, how]),
      };
    }
  };
};

function button(
  state: PlayerState,
  { hero = HERO, ok = true, focused = [] as unknown[], shown = [] as unknown[] } = {},
) {
  const { sent, send } = spy(ok);
  const said: string[] = [];
  const onSaid = (one: string) => said.push(one);
  const props = { lang: "fr" as const, hero, send, onSaid };
  const view = mountLive(HeroFollow, { ...props, state }, watched(focused, shown));
  const find = (id: string) =>
    (walk(view.tree()) as Node[]).find((one) => one.props["data-testid"] === id);
  return {
    ...{ sent, said },
    text: (id: string) => find(id)?.props.children,
    has: (id: string) => find(id) !== undefined,
    touch: () => find("hero-follow")?.props.onClick?.(),
    become: (next: PlayerState) => {
      view.set({ ...props, state: next });
    },
    tree: () => view.tree(),
  };
}

const markup = (node: ReactElement): string => renderToStaticMarkup(node);
const sheet = (state: PlayerState, hero: HeroId): string =>
  markup(
    createElement(HeroOverview, {
      ...{ state, lang: "fr" as const, hero, send: spy(true).send, fed: false },
      ...{ ready: () => true, onSaid: nothing, onDevour: nothing, onChests: nothing },
    }),
  );
const help = (state: PlayerState, hero: HeroId = HERO): string =>
  markup(createElement(FightEssences, { state, lang: "fr", hero }));

const drawn = (state: PlayerState): string =>
  markup(
    createElement(HeroFollow, {
      ...{ state, lang: "fr" as const, hero: HERO, send: spy(true).send, onSaid: nothing },
    }),
  );

describe("suivre un héros (ADR 0256)", () => {
  it("un toucher envoie l'ordre, le dit à voix haute, sans demander confirmation", () => {
    const shown = button(fighter({}, having()));
    shown.touch();
    expect(shown.sent).toEqual([{ type: "followHero", hero: HERO }]);
    expect(shown.said).toEqual(["Vous suivez Mosasaure."]);
  });

  it("une fois suivi, le bouton laisse la place au mot « Suivi »", () => {
    const html = drawn(fighter({ followed: HERO }, having()));
    expect(html).not.toContain("<button");
    expect(html).toMatch(/data-testid="hero-followed"><svg[^>]*data-icon="done".*<\/svg>Suivi</);
  });

  it("un autre héros est suivi : le bouton reste, pour changer", () => {
    expect(button(fighter({ followed: OTHER }, having())).has("hero-follow")).toBe(true);
  });

  it("la pastille est sur « Suivre » tant que des essences attendent", () => {
    expect(drawn(fighter({}, having()))).not.toContain("follow-dot");
    expect(drawn(fighter({ waiting: 2 }, having()))).toContain('data-testid="follow-dot"');
  });

  it("avant son palier, sur un Mythique, ou avec toutes ses essences : pas de bouton", () => {
    expect(button(fighter({}, { ...having(), tier: 7 })).tree()).toBeNull();
    expect(button(fighter({}, having()), { hero: MYTHIC }).tree()).toBeNull();
    expect(button(fighter({}, full)).tree()).toBeNull();
    expect(drawn(fighter({ followed: HERO }, full))).toContain("hero-followed");
  });

  it("refusé sur l'appareil : la fiche le dit, et le bouton reste", () => {
    const shown = button(fighter({}, having()), { ok: false });
    shown.touch();
    expect(shown.said).toEqual([]);
    expect(shown.has("follow-refused")).toBe(true);
    expect(shown.has("hero-follow")).toBe(true);
  });

  type Refusal = (order: Order, code: string | null) => unknown;
  const refusing = (): Refusal => {
    let hear: Refusal = () => undefined;
    held._currentValue = ((type: string, listener: Refusal) => {
      expect(type).toBe("followHero");
      hear = listener;
      return () => undefined;
    }) as unknown as ListenRefusals;
    return (order, code) => hear(order, code);
  };

  it("refusé parce que le héros s'est rempli ailleurs : la fiche dit pourquoi", () => {
    const tell = refusing();
    const shown = button(fighter({}, having()));
    shown.become(fighter({}, full));
    expect(shown.tree()).toBeNull();
    tell({ type: "followHero", hero: HERO }, "maxStars");
    expect(shown.has("hero-follow")).toBe(false);
    expect(shown.text("follow-refused")).toContain("Il a de quoi gagner toutes ses étoiles.");
  });

  it("refusé ou accepté, le focus reste au choix", () => {
    const tell = refusing();
    const focused: unknown[] = [];
    const shown = button(fighter({}, having()), { focused });
    tell({ type: "followHero", hero: HERO }, null);
    shown.tree();
    expect(focused).toEqual(["hero-follow"]);
    shown.become(fighter({}, full));
    expect(focused).toEqual(["hero-follow", "follow-refused"]);
    shown.become(fighter({}, having()));
    shown.touch();
    focused.length = 0;
    shown.become(fighter({ followed: HERO }, having()));
    const word = shown.tree() as ReactElement<never>;
    mountLive(word.type as (props: never) => unknown, word.props, watched(focused));
    expect(focused).toEqual(["hero-followed"]);
  });

  it("refusé par le serveur : la fiche défile jusqu'à la raison, si elle est cachée", () => {
    const tell = refusing();
    const shown: unknown[] = [];
    const view = button(fighter({}, having()), { shown });
    view.tree();
    expect(shown).toEqual([]);
    tell({ type: "followHero", hero: HERO }, null);
    view.tree();
    expect(shown).toEqual([["follow-refused", { block: "nearest" }]]);
    view.become(fighter({}, full));
    expect(shown).toEqual(Array(2).fill(["follow-refused", { block: "nearest" }]));
  });

  it("refusé par le serveur : seule la fiche de ce héros le dit", () => {
    const tell = refusing();
    const shown = button(fighter({}, having()));
    expect(tell({ type: "followHero", hero: OTHER }, "maxStars")).toBe(false);
    expect(shown.has("follow-refused")).toBe(false);
    expect(tell({ type: "followHero", hero: HERO }, "maxStars")).toBe(true);
    expect(shown.has("follow-refused")).toBe(true);
  });

  it("la fiche le montre, héros trouvé ou à trouver, une seule fois", () => {
    for (const hero of [HERO, OTHER])
      expect(sheet(fighter({}, having()), hero).split('data-testid="hero-follow"')).toHaveLength(2);
    expect(sheet(fighter({}, having()), MYTHIC)).not.toContain("hero-follow");
  });
});

describe("le « ? » d'un héros à suivre", () => {
  it("dit les quatre gains et le compte du jour, lus dans les données", () => {
    const html = help(fighter({ followed: HERO, paid: { newFoe: 1, revenge: 1 } }, having()));
    expect(html).toContain("Vos combats lui donnent des essences.");
    expect(html.match(/<dt>/g)).toHaveLength(4);
    expect(html).toMatch(
      /Se venger dans les 24 heures.*\+4.*Aujourd’hui\u00A0:.*1\u00A0\/\u00A01/s,
    );
    expect(html).toMatch(/Battre un nouveau rival.*\+2.*1\u00A0\/\u00A02/s);
    expect(html).toContain("Payé 0 fois sur 2 aujourd’hui");
  });

  it("l'aide dit quand une attaque repoussée ne paie pas", () => {
    const state = fighter({}, having());
    expect(help(state)).toContain("Repousser un rival pour la première fois");
    expect(help(state)).toMatch(
      /espèce humaine ne compte qu’à partir de 50\u00A0% de votre défense/,
    );
    const english = markup(createElement(FightEssences, { state, lang: "en", hero: HERO }));
    expect(english).toContain("Repel a rival for the first time");
    expect(english).toContain("only counts from 50% of your defence.");
  });

  it("le compte du jour : le mot en police de texte, le compte en chiffres", () => {
    const html = help(fighter({ followed: HERO, paid: { revenge: 1 } }, having()));
    expect(html).toContain('<span class="fact-name">Aujourd’hui\u00A0:</span>');
    expect(html).toContain('<span class="fact-text">1\u00A0/\u00A01</span>');
    const css = readSheet("../ui/HeroSheet.css");
    expect(ruleOf(css, ".hero-lines .fact-name")).toContain("font-family: var(--font-text)");
  });

  it("le compte d'hier ne compte plus", () => {
    const html = help(fighter({ followed: HERO, day: 3, paid: { newFoe: 2 } }, having()));
    expect(html).toContain("Payé 0 fois sur 2 aujourd’hui");
    expect(html).not.toContain("Payé 2 fois");
  });

  it("le Léviathan ne se dit qu'une fois ouvert (B-23), et rien avant le palier", () => {
    expect(help(fighter({}, { ...having(), tier: 8 }))).not.toContain("Léviathan");
    expect(help(fighter({}, { ...having(), tier: 7 }))).toBe("");
  });

  it("un Mythique dit pourquoi, un héros comblé aussi, sans la liste", () => {
    const mythic = help(fighter({}, having()), MYTHIC);
    expect(mythic).toContain("Un Mythique ne se suit pas");
    expect(mythic).not.toContain("<dl");
    expect(help(fighter({}, full))).toContain("Suivez un autre héros.");
  });
});

describe("dans la collection", () => {
  const grid = (state: PlayerState): string =>
    markup(
      createElement(HeroCollection, { state, lang: "fr", onOpenHero: nothing, onBack: nothing }),
    );

  it("le héros suivi porte son mot, à l'œil et à la voix, et lui seul", () => {
    const html = grid(fighter({ followed: OTHER }, having()));
    expect(html.match(/data-testid="hero-card-followed"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Ichtyosaure, à découvrir. Suivi."');
    expect(html.match(/is-followed/g)).toHaveLength(1);
    expect(grid(fighter({ followed: OTHER }, { ...having(), tier: 7 }))).not.toContain("Suivi");
    const named = (state: PlayerState) => collectionLegend("fr", state).map(({ id }) => id);
    expect(named(fighter({ followed: OTHER }, having()))).toContain("done");
    expect(named(fighter({}, having()))).not.toContain("done");
  });

  it("une ligne dit ce qui attend, puis, le choix fait, qui le reçoit, sans disparaître", () => {
    const props = { lang: "fr" as const };
    const view = mountLive(FollowLine, { ...props, state: fighter({ waiting: 6 }) });
    const text = () => (view.tree() as Node).props.children;
    expect(text()).toBe("6 essences attendent. Choisissez le héros à suivre.");
    view.set({ ...props, state: fighter({ waiting: 0, followed: HERO }) });
    expect(text()).toBe("Vos combats donnent leurs essences à Mosasaure.");
    const calm = mountLive(FollowLine, { ...props, state: fighter({ waiting: 0 }) });
    calm.set({ ...props, state: fighter({ waiting: 2 }) });
    expect(calm.tree()).toBeNull();
  });

  it("un choix qui forme le héros ferme sa fiche ; un choix qui n'en forme pas la laisse", () => {
    vi.stubGlobal("window", { innerHeight: 700 });
    vi.stubGlobal("document", { querySelector: () => null, querySelectorAll: () => [] });
    const need = HEROES.rarities[rarityOf(OTHER)].cells;
    for (const [waiting, stays] of [
      [1, true],
      [need, false],
    ] as const) {
      const state = fighter({ waiting }, having());
      const live = mountLive(HeroesView, {
        ...{ state, lang: "fr" as const, view: "collection" as const, isHeld: false },
        ...{ onView: nothing, onScene: nothing },
        send: (order: Order) => applyOrder(state, order, state.now),
      });
      propsOf(live.tree(), HeroCollection)?.onOpenHero(OTHER);
      const open = propsOf(live.tree(), HeroSheet);
      expect(open?.send({ type: "followHero", hero: OTHER }).ok).toBe(true);
      expect(propsOf(live.tree(), HeroSheet) !== null).toBe(stays);
    }
  });
});
