import { advance, applyOrder, partyOf, sortieArrival } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import * as gestures from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { LEADER, hunt, sent, troopPlayer } from "../game/sorties.fixture";
import { HeroStars } from "./HeroPlate";
import { HeroStrip } from "./HeroStrip";
import { HeroTeam } from "./HeroTeam";
import { MarchRows } from "./MarchRows";
import { MarchSheet } from "./MarchSheet";
import { PartyShortcuts } from "./PartyPicker";
import { SaveDock } from "./SaveDock";
import { SendSheet } from "./SendSheet";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const army = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...troopPlayer(),
  troops: partyOf({ hunter: 30, carrier: 30 }),
  ...more,
});
const team = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTeam, {
      ...{ state, lang: "fr", help: null, onOrder: () => true, onCollection: nothing },
    }),
  );
const row = (html: string, march: number): string =>
  new RegExp(`<button[^>]*data-testid="march-${String(march)}".*?</button>`, "s").exec(html)?.[0] ??
  "";
const played = (state: PlayerState, order: Order): PlayerState => {
  const result = applyOrder(state, order, state.now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
};

const MIXED = "heros-tiktaalik";

function setting(state: PlayerState, march: number, accepts: (order: Order) => boolean) {
  const orders: Order[] = [];
  const onClose = vi.fn();
  const props = {
    ...{ lang: "fr" as const, march, onClose },
    onOrder: (order: Order) => orders.push(order) > 0 && accepts(order),
  };
  const live = mountLive(MarchSheet, { ...props, state });
  const sheet = () => propsOf(live.tree(), SendSheet);
  return {
    ...{ orders, onClose },
    become: (next: PlayerState) => {
      live.set({ ...props, state: next });
    },
    lead: (hero: typeof MIXED | null) => propsOf(live.tree(), HeroStrip)?.onLead?.(hero),
    fewer: () => propsOf(sheet()?.quick, PartyShortcuts)?.pick.choose("third"),
    save: () => propsOf(sheet()?.dock, SaveDock)?.onSave(),
  };
}

const duo = (more: Partial<PlayerState> = {}): PlayerState => {
  const state = army(more);
  const owned = { ...state.heroes.owned, [MIXED]: { level: 1, stars: 0, experience: 0 } };
  return { ...state, heroes: { ...state.heroes, owned } };
};

describe("le réglage d'une marche (ADR 0280)", () => {
  it("une naissance pendant le réglage n'empêche pas d'enregistrer le héros", () => {
    const before = duo({ troops: partyOf({ hunter: 10, swift: 2 }) });
    const after = { ...before, troops: partyOf({ hunter: 11, swift: 2 }) };
    const sheet = setting(before, 1, (order) => applyOrder(after, order, after.now).ok);
    sheet.become(after);
    sheet.lead(null);
    sheet.save();
    expect(sheet.orders).toHaveLength(1);
    expect(sheet.onClose).toHaveBeenCalledTimes(1);
  });

  it("seul un héros changé se compte, comme choisi sous sa place (C-17)", () => {
    const noted = vi.spyOn(gestures, "noteGesture").mockImplementation(() => undefined);
    const heroes = () =>
      noted.mock.calls.map(([name]) => name).filter((name) => name.startsWith("hero"));
    const cells = setting(duo(), 0, () => true);
    cells.fewer();
    cells.save();
    expect(cells.orders).toHaveLength(1);
    expect(heroes()).toEqual([]);
    const lead = setting(duo(), 0, () => true);
    lead.lead(MIXED);
    lead.save();
    expect(lead.orders).toHaveLength(1);
    expect(heroes()).toEqual(["heroPlaced"]);
    noted.mockRestore();
  });
});

describe("le Symbiosome : trois marches (ADR 0280)", () => {
  it("équilibrée d'office : trois lignes prêtes, le héros d'attaque en tête de la première", () => {
    const html = team(army());
    expect(html).toMatch(/<option value="balanced" selected="">Équilibrée</);
    for (const march of [1, 2, 3]) {
      expect(row(html, march)).toContain('data-status="ready"');
      expect(row(html, march)).toMatch(/aria-label="Votre groupe\s: 20"/);
    }
    expect(row(html, 1)).toContain("Prête");
    expect(row(html, 1)).not.toContain("Sans héros");
    expect(row(html, 2)).toContain("Sans héros");
  });

  it("une marche dehors dit quand elle rentre, une marche incomplète combien il manque", () => {
    const out = played(army(), { ...hunt(0), party: partyOf({ hunter: 9 }), march: 0 } as Order);
    expect(row(team(out), 1)).toMatch(/data-status="out".*En route · \d/s);
    const asked = { type: "setMarch", march: 1, hero: null, party: partyOf({ hunter: 10 }) };
    const fewer = { ...played(army(), asked as Order), troops: partyOf({ hunter: 12 }) };
    expect(row(team(fewer), 2)).toMatch(/data-status="short".*Il manque 8/s);
  });

  it("une marche dehors dit sa phase : en route, au combat, retour", () => {
    const out = played(army(), { ...hunt(0), party: partyOf({ hunter: 9 }), march: 0 } as Order);
    const [sortie] = out.sorties;
    if (sortie?.type !== "hunt") throw new Error("une chasse attendue");
    const fight = { ...out, now: sortieArrival(sortie) };
    const back = advance(out, sortie.returnsAt - 1000).state;
    expect(row(team(out), 1)).toMatch(/march-status">En route · \d/);
    expect(row(team(fight), 1)).toMatch(/march-status">Au combat · \d/);
    expect(row(team(back), 1)).toMatch(/march-status">Retour · \d/);
  });

  it("aucune marche avant le palier des troupes (F-03)", () => {
    expect(team(army({ tier: 3 }))).not.toContain('data-testid="marches"');
    expect(team(army({ tier: 3 }))).toContain('data-testid="hero-collection-door"');
  });

  it("la liste envoie l'ordre, et toucher une marche ouvre son réglage", () => {
    const orders: Order[] = [];
    const props = {
      ...{ state: army(), lang: "fr" as const },
      onOrder: (order: Order) => orders.push(order) > 0,
    };
    const live = mountLive(MarchRows, props);
    type Node = ReactElement<{
      readonly onChange?: (event: object) => void;
      readonly onOpen?: () => void;
    }>;
    const nodes = (): Node[] => walk(live.tree()) as Node[];
    const list = nodes().find((node) => node.type === "select");
    list?.props.onChange?.({ target: { value: "custom" } });
    expect(orders).toEqual([{ type: "setMarchMode", mode: "custom" }]);
    nodes()
      .filter((node) => node.props.onOpen !== undefined)[1]
      ?.props.onOpen?.();
    expect(propsOf(live.tree(), MarchSheet)?.march).toBe(1);
  });

  it("le réglage s'ouvre sur la marche telle qu'elle est, son héros choisi", () => {
    const html = renderToStaticMarkup(
      createElement(MarchSheet, {
        ...{ state: army(), lang: "fr", march: 0, onClose: nothing, onOrder: () => true },
      }),
    );
    expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*strip-offense-${LEADER}`));
    expect(html).toContain("Enregistrer");
    expect(html).toContain("<b>20</b>");
  });

  it("le héros parti à la main n'apparaît pas à la tête d'une marche équilibrée", () => {
    const html = team(sent(troopPlayer(), hunt(0)));
    expect(row(html, 1)).toContain("Sans héros");
  });

  it("les étoiles d'un héros : la phrase suit le nombre (G-35)", () => {
    const stars = (n: number, lang: "fr" | "en") =>
      renderToStaticMarkup(createElement(HeroStars, { stars: n, lang }));
    expect(stars(1, "fr")).toContain('aria-label="1 étoile sur 5"');
    expect(stars(1, "en")).toContain('aria-label="1 star out of 5"');
    expect(stars(3, "fr")).toContain('aria-label="3 étoiles sur 5"');
  });
});
