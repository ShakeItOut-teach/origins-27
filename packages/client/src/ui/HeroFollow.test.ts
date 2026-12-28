import { newHeroes } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { createElement } from "react";
import type * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fighter } from "../game/essences.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import { neverRefused } from "../game/orderQueue";
import type { ListenRefusals } from "../game/orderQueue";
import { OrderRefusals } from "../game/orderRefusals";
import { FightEssences } from "./FightEssences";
import { FollowLine } from "./FollowLine";
import { HeroCollection } from "./HeroCollection";
import { HeroFollow } from "./HeroFollow";
import { HeroOverview } from "./HeroOverview";
import { walk } from "./heldHooks.fixture";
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
  readonly children?: unknown;
}>;
const held = OrderRefusals as unknown as { _currentValue: ListenRefusals };

afterEach(() => {
  held._currentValue = neverRefused;
});

function button(state: PlayerState, { hero = HERO, ok = true } = {}) {
  const { sent, send } = spy(ok);
  const said: string[] = [];
  const onSaid = (one: string) => said.push(one);
  const props = { lang: "fr" as const, hero, send, onSaid };
  const view = mountLive(HeroFollow, { ...props, state });
  const find = (id: string) =>
    (walk(view.tree()) as Node[]).find((one) => one.props["data-testid"] === id);
  return {
    ...{ sent, said },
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
    expect(html).toMatch(/data-testid="hero-followed">Suivi</);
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

  it("refusé par le serveur : seule la fiche de ce héros le dit", () => {
    let hear: ((order: Order, code: string | null) => unknown) | null = null;
    held._currentValue = ((type: string, listener: typeof hear) => {
      expect(type).toBe("followHero");
      hear = listener;
      return () => undefined;
    }) as unknown as ListenRefusals;
    const shown = button(fighter({}, having()));
    const tell = hear as unknown as (order: Order, code: string | null) => unknown;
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
    expect(html).toMatch(/Se venger dans les 24 heures.*\+4.*1\u00A0\/\u00A01/s);
    expect(html).toMatch(/Battre un ennemi nouveau.*\+2.*1\u00A0\/\u00A02/s);
    expect(html).toContain("Payé 0 fois sur 2 aujourd’hui");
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
    expect(html).toContain('aria-label="Ichtyosaure, à découvrir, Suivi"');
    expect(grid(fighter({ followed: OTHER }, { ...having(), tier: 7 }))).not.toContain("Suivi");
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
});
