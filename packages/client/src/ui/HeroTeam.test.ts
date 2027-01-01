import { applyOrder, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { LEADER, hunt, sent, troopPlayer } from "../game/sorties.fixture";
import { HeroStars } from "./HeroPlate";
import { HeroTeam } from "./HeroTeam";
import { MarchRows } from "./MarchRows";
import { MarchSheet } from "./MarchSheet";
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
    expect(row(team(out), 1)).toMatch(/data-status="out".*En route\u00a0: \d/s);
    const asked = { type: "setMarch", march: 1, hero: null, party: partyOf({ hunter: 10 }) };
    const fewer = { ...played(army(), asked as Order), troops: partyOf({ hunter: 12 }) };
    expect(row(team(fewer), 2)).toMatch(/data-status="short".*Il manque 8/s);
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
