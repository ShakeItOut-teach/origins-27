import { reachableRivals } from "@o27/core";
import type { EssenceGain, PlayerState, Report, Rival } from "@o27/core";
import type * as Gestures from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HOUR_MS, NOW, ago, essences, fighter } from "../game/essences.fixture";
import { essenceTitle } from "../game/essenceReport";
import { Friends } from "../game/friendDesk";
import type { FriendDesk } from "../game/friendDesk";
import { sharedFriendsBook } from "../game/friendsBook";
import { mountLive } from "../game/liveHooks.fixture";
import { takeFreshFocus } from "../game/mapFocus";
import { neighbour, withHuman } from "../game/neighbours.fixture";
import { createPlayedLink } from "../game/playedLink";
import { BattleSheet } from "./BattleSheet";
import { CombatCard } from "./CombatCard";
import { FriendFights } from "./FriendFights";
import { IconLegend, LegendButton } from "./IconLegend";
import { propsOf, walk } from "./heldHooks.fixture";
import { RevengeGo } from "./RevengeGo";
import { RivalSheet } from "./RivalSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
type Inside = (titleId: string) => unknown;

const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", async (original) => ({
  ...(await original<typeof Gestures>()),
  noteGesture: noted,
}));

const noop = (): void => undefined;
const html = (part: ReactElement): string => renderToStaticMarkup(part);
const ids = (page: string, start: string): string[] =>
  [...page.matchAll(/data-testid="([^"]+)"/g)].flatMap(([, id]) =>
    id?.startsWith(start) === true ? [id] : [],
  );

const hit = (state: PlayerState, rival: Rival, more = {}): PlayerState => ({
  ...{ ...state, now: NOW },
  heroes: { ...state.heroes, essences: essences({ attackers: { [rival.id]: ago(5) }, ...more }) },
});
const calm = fighter();
const [rival = neighbour(calm)] = reachableRivals(calm);
const punished = hit(calm, rival);

type Fight = Report & { readonly kind: "defense" | "raid" };
const story = (more: Partial<Fight> = {}): Fight => ({
  ...{ at: NOW - HOUR_MS, kind: "raid", won: true, who: rival.id, sugar: 0, bricks: 0 },
  ...{ proteins: 0, lost: 0, troops: 0, ...more },
});
const two: EssenceGain = {
  ...{ hero: "heros-mosasaure", gains: { revenge: 4, newFoe: 2 }, waiting: 0 },
};

const sheet = (state: PlayerState, who: Rival, lang: Lang = "fr"): ReactElement =>
  createElement(RivalSheet, { state, rival: who, lang, onOrder: () => false, onClose: noop });
const told = (
  state: PlayerState,
  report: Report,
  onOrder: (() => boolean) | undefined,
  known = true,
): ReactElement =>
  createElement(BattleSheet, {
    ...{ state: { ...state, reports: [report] }, lang: "fr", report, known, onClose: noop },
    ...{ names: undefined, onOrder },
  });
const battle = (report: Report, known = true): string =>
  html(told(calm, report, () => true, known));
const card = (essencesGained?: EssenceGain): string =>
  html(
    createElement(CombatCard, {
      ...{ state: calm, lang: "fr", boosts: 0, more: false, onDetail: noop, onNext: noop },
      report: story(essencesGained === undefined ? {} : { essences: essencesGained }),
    }),
  );

const met = withHuman(calm, rival);
const human = { met, state: hit(met.state, met.rival) };
const deskOf = (slots: readonly number[]): FriendDesk => {
  const friends = slots.map((slot) => ({ id: 4, name: "Ragophe", portrait: null, slot }));
  const page = { code: "K7PM2Q", counted: 0, chests: 0, friends, news: [] };
  return {
    clock: () => 0,
    ask: () => Promise.resolve(Response.json({ ...page, requests: [], sent: [] })),
    store: {
      ...{ friendPageAsked: () => noop, friendRequestSeen: noop, getFriendRequests: () => 0 },
      ...{ getSeenRequests: () => new Set<number>(), getFriendChests: () => 0 },
    },
    link: createPlayedLink(),
  };
};
const opened = async (desk: FriendDesk): Promise<FriendDesk> => {
  await sharedFriendsBook(desk).open();
  return desk;
};
const beside = (desk: FriendDesk, part: ReactElement): string =>
  html(createElement(Friends.Provider, { value: desk }, part));

describe("la fiche d'un rival à punir (ADR 0256)", () => {
  it("dit le temps qui reste et ce que la vengeance rapporte, en français et en anglais", () => {
    const page = html(sheet(punished, rival));
    expect(page).toContain('data-testid="revenge"');
    expect(page).toMatch(/Vengeance\s: encore 19 h 00, \+4\sessences/);
    expect(html(sheet(punished, rival, "en"))).toMatch(/Revenge: 19 h 00 left, \+4\sessences/);
  });

  it("rien pour un autre, une vengeance déjà payée, ni avant le palier", () => {
    expect(html(sheet(calm, rival))).not.toContain('data-testid="revenge"');
    const paid = hit(calm, rival, { paid: { revenge: 1 } });
    expect(html(sheet(paid, rival))).not.toContain('data-testid="revenge"');
    expect(html(sheet({ ...punished, tier: 7 }, rival))).not.toContain('data-testid="revenge"');
  });

  it("un ami : la fiche dit que ses combats n'en donnent pas, sans promettre de vengeance", async () => {
    const { met, state } = human;
    const desk = await opened(deskOf([Number(met.rival.id.slice(2))]));
    const among = (known: PlayerState): string => beside(desk, sheet(known, met.rival));
    expect(among(state)).toContain("Un combat entre amis ne donne pas d");
    expect(among(state)).not.toContain('data-testid="revenge"');
    expect(among({ ...state, tier: 7 })).not.toContain('data-testid="friend-fights"');
    expect(html(sheet(state, met.rival))).toContain('data-testid="revenge"');
  });

  it("tant que la page des amis n'a pas répondu : le temps, jamais le gain (T1-2)", async () => {
    const { met, state } = human;
    const page = beside(deskOf([]), sheet(state, met.rival));
    expect(page).toMatch(/Vengeance\s: encore 19 h 00</);
    expect(page).not.toContain("+4");
    expect(beside(await opened(deskOf([])), sheet(state, met.rival))).toMatch(/\+4\sessences/);
  });

  it("la phrase des amis n'existe pas avant le palier (F-03)", () => {
    const line = (tier: number): string =>
      html(
        createElement(FriendFights, {
          state: fighter({}, { tier }),
          lang: "fr",
          className: "",
          isKnown: true,
        }),
      );
    expect(line(7)).toBe("");
    expect(line(8)).toContain("friend-fights");
  });
});

describe("les essences dans les rapports (ADR 0256)", () => {
  it("deux gains, une seule ligne : le héros, l'icône et le total (G-60)", () => {
    const page = battle(story({ essences: two }));
    expect(ids(page, "essence-")).toEqual(["essence-gains", "essence-paid"]);
    const line = page.slice(page.indexOf('data-testid="essence-gains"')).split("</section>")[0];
    expect(line).toContain("hero-medal");
    expect(line).toMatch(/aria-label="Essences pour Mosasaure\s: 6"/);
    expect(line).toContain('data-icon="heroCells"');
    expect(line).toContain('<span class="fact-text">+6</span>');
    expect(page).not.toMatch(/Vengeance|Nouveau rival/);
  });

  it("le « ? » du rapport nomme l'icône des essences et celle du temps, si elles y sont", () => {
    const named = (essencesGained?: EssenceGain) => {
      const more = essencesGained === undefined ? {} : { essences: essencesGained };
      const live = mountLive(BattleSheet, {
        ...{ state: punished, lang: "fr" as const, known: true, names: undefined, onClose: noop },
        ...{ report: story({ kind: "defense", ...more }), onOrder: () => true },
      });
      const inside = () => (live.tree() as ReactElement<{ children: Inside }>).props.children("t");
      propsOf(inside(), LegendButton)?.legend.toggle();
      return (propsOf(inside(), IconLegend)?.entries ?? []).map(({ id, text }) => [id, text]);
    };
    expect(named(two)).toContainEqual(["heroCells", "Essences gagnées pour un héros"]);
    expect(named(two)).toContainEqual(["time", translate("fr", "legend.time")]);
    expect(named().map(([id]) => id)).not.toContain("heroCells");
    expect(named({ ...two, waiting: 6 }).map(([id]) => id)).not.toContain("heroCells");
  });

  it("sans héros suivi : elles attendent un choix ; le trop-plein aussi se dit", () => {
    const waits = battle(story({ essences: { ...two, hero: null, waiting: 6 } }));
    expect(ids(waits, "essence-")[0]).toBe("essence-waits");
    expect(waits).not.toContain('data-testid="essence-left"');
    const some = battle(story({ essences: { ...two, waiting: 1 } }));
    expect(ids(some, "essence-")).toEqual(["essence-gains", "essence-paid", "essence-left"]);
    expect(some).toContain('<span class="fact-text">+5</span>');
  });

  it("sans héros suivi, le rapport et la carte disent où les essences attendent", () => {
    const waits = { ...two, hero: null, waiting: 6 };
    for (const page of [battle(story({ essences: waits })), card(waits)])
      expect(page).toContain("Essences en attente au Symbiosome");
    expect(essenceTitle("en", waits)).toBe("Essences waiting in the Symbiosome");
  });

  it("rien quand le combat n'en donne pas, ni quand le rapport se raconte à un autre", () => {
    expect(ids(battle(story()), "essence-")).toEqual([]);
    expect(ids(battle(story({ essences: two }), false), "essence-")).toEqual([]);
  });

  it("la carte courte les montre aussi, sous le butin", () => {
    expect(ids(card(two), "essence-")).toEqual(["essence-revenge", "essence-newFoe"]);
    expect(card(two)).toContain("Nouveau rival");
    expect(card(two)).toContain('data-testid="combat-card-essences"');
    expect(card()).not.toContain("essence");
  });
});

describe("« Se venger » sous le rapport d'une attaque reçue (ADR 0256)", () => {
  const under = (state: PlayerState, report: Report, onOrder?: () => boolean): string =>
    html(told(state, report, onOrder));
  const suffered = story({ kind: "defense", won: false });

  it("un seul bouton, avec le gain et le temps qui reste", () => {
    const page = under(punished, suffered, () => true);
    expect(ids(page, "revenge")).toEqual(["revenge-go", "revenge-left"]);
    expect(page.match(/class="button"/g)).toHaveLength(1);
    expect(page).toMatch(/Se venger\s: \+4\sessences/);
  });

  it("jamais sans pouvoir agir, une fois vengé, ni sous une attaque envoyée", () => {
    expect(ids(under(punished, suffered), "revenge")).toEqual([]);
    expect(
      ids(
        under(calm, suffered, () => true),
        "revenge",
      ),
    ).toEqual([]);
    expect(
      ids(
        under(punished, story(), () => true),
        "revenge",
      ),
    ).toEqual([]);
  });

  it("un rival devenu ami ne propose pas de se venger ; sans réponse, le temps sans le gain", async () => {
    const story = { ...suffered, who: met.rival.id };
    const page = (desk: FriendDesk): string =>
      beside(
        desk,
        told(human.state, story, () => true),
      );
    expect(ids(page(await opened(deskOf([Number(met.rival.id.slice(2))]))), "revenge")).toEqual([]);
    const unknown = page(deskOf([]));
    expect(ids(unknown, "revenge")).toEqual(["revenge-go", "revenge-left"]);
    expect(unknown).toMatch(/Se venger<\/button>/);
    expect(page(await opened(deskOf([])))).toMatch(/Se venger\s: \+4\sessences/);
  });

  it("Se venger ouvre le rival sur la carte et ferme le rapport", () => {
    takeFreshFocus();
    noted.mockClear();
    const onClose = vi.fn();
    const offer = { rival, leftMs: HOUR_MS, essences: 4 };
    const go = walk(RevengeGo({ lang: "fr", offer, onClose })).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === "revenge-go",
    );
    (go?.props as { onClick: () => void }).onClick();
    expect(takeFreshFocus()).toMatchObject({ spot: { x: rival.x, y: rival.y }, id: rival.id });
    expect(noted.mock.calls).toEqual([["revengeGo"]]);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
