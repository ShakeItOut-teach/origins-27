import { DAY_MS, MICRO, createPlayer } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import type { ListenRefusals } from "../game/orderQueue";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { DescentPart } from "./DescentPart";
import { propsOf } from "./heldHooks.fixture";
import { mapProps } from "./mapView.fixture";
import { MapOverlays } from "./MapView";
import { MigrateSheet } from "./MigrateSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 26 * DAY_MS;

function player(zone: number, change: Partial<PlayerState> = {}): PlayerState {
  return {
    ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
    tier: 9,
    zone,
    resources: { sugar: 40_000 * MICRO, bricks: 40_000 * MICRO, proteins: 3_000 * MICRO },
    nextRaidAt: NOW + 9 * DAY_MS,
    ...change,
  };
}

function open(state: PlayerState, more: { lang?: Lang; isAttacked?: boolean } = {}) {
  const sent: Order[] = [];
  const went: OceanCell[] = [];
  const closed = vi.fn();
  const props: ComponentProps<typeof MigrateSheet> = {
    state,
    lang: "fr",
    isAttacked: false,
    onClose: closed,
    onOrder: (order) => {
      sent.push(order);
      return true;
    },
    onOpenStore: () => undefined,
    onMoved: (cell) => {
      went.push({ x: cell.x, y: cell.y });
    },
    ...more,
  };
  const live = mountLive(MigrateSheet, props);
  const part = () => propsOf(live.tree(), DescentPart);
  return {
    html: () => renderToStaticMarkup(live.tree() as ReactNode),
    ask: () => {
      part()?.onAsk(true);
    },
    stay: () => {
      part()?.onAsk(false);
    },
    go: () => {
      part()?.onGo();
    },
    become: (next: PlayerState) => {
      live.set({ ...props, state: next });
    },
    ...{ sent, went, closed },
  };
}

const said = (key: TextKey, lang: Lang = "fr"): string => translate(lang, key);
const has = (html: string, testId: string): boolean => html.includes(`data-testid="${testId}"`);
const isOff = (html: string, testId: string): boolean =>
  new RegExp(`<button[^>]*disabled[^>]*data-testid="${testId}"`).test(html);
const mains = (html: string): number => html.split('class="button"').length - 1;

describe("la fiche de la zone : « Redescendre » sous « Remonter » (ADR 0243)", () => {
  it("dans les abysses, elle ne propose que de remonter", () => {
    const html = open(player(0)).html();
    expect(has(html, "migrate-send")).toBe(true);
    expect(has(html, "descend")).toBe(false);
    expect(html).not.toContain(said("action.descend"));
  });

  it("plus haut, elle dit ce qu'on trouve en bas, et que c'est gratuit", () => {
    const html = open(player(2)).html();
    expect(html).toContain(said("label.descendText").replace("{zone}", said("zone.1.name")));
    expect(isOff(html, "descend")).toBe(false);
    expect(mains(html)).toBe(1);
  });

  it("tout en haut des eaux, on ne remonte plus, mais on peut redescendre", () => {
    const html = open(player(3)).html();
    expect(has(html, "migrate-send")).toBe(false);
    expect(isOff(html, "descend")).toBe(false);
  });

  it("en anglais aussi", () => {
    const html = open(player(2), { lang: "en" }).html();
    expect(html).toContain(
      said("label.descendText", "en").replace("{zone}", said("zone.1.name", "en")),
    );
  });

  it("un premier toucher demande confirmation, avec le prix pour remonter ; rien n'est envoyé (F-13)", () => {
    const sheet = open(player(2));
    sheet.ask();
    const html = sheet.html();
    expect(html).toContain(said("label.descendToZone").replace("{zone}", said("zone.1.name")));
    expect(html).toContain(said("label.descendSure"));
    expect(html).toContain('class="costs"');
    expect(has(html, "migrate-send")).toBe(false);
    expect(mains(html)).toBe(1);
    expect(sheet.sent).toEqual([]);
    sheet.stay();
    expect(has(sheet.html(), "migrate-send")).toBe(true);
    expect(sheet.sent).toEqual([]);
  });

  it("confirmé : l'ordre part, la fiche se ferme, la carte va à la nouvelle case", () => {
    const sheet = open(player(2));
    sheet.ask();
    sheet.go();
    expect(sheet.sent).toEqual([{ type: "descend", zone: 1 }]);
    expect(sheet.closed).toHaveBeenCalledOnce();
    expect(sheet.went).toHaveLength(1);
  });

  it("une attaque annoncée pendant la confirmation la referme, et le refus se lit", () => {
    const sheet = open(player(2));
    sheet.ask();
    sheet.become(player(2, { shieldUntil: 0, nextRaidAt: NOW + 60_000, nightStart: null }));
    const html = sheet.html();
    expect(has(html, "descend-confirm")).toBe(false);
    expect(isOff(html, "descend")).toBe(true);
    expect(html).toContain(said("state.moveUnderAttack"));
  });
});

describe("chaque refus est écrit sous le bouton éteint (G-13, G-38)", () => {
  const trip = { x: 3, y: 4, startsAt: NOW - 60_000, arrivesAt: NOW + 3_600_000 };
  const cases: readonly [string, PlayerState, boolean, string][] = [
    ["un trajet en cours", player(2, { move: trip }), false, said("state.moving")],
    [
      "la sortie des eaux",
      player(3, { apex: { endsAt: NOW + 60_000, place: 0 } }),
      false,
      said("state.descendLeaving"),
    ],
    ["un vrai joueur attaque", player(2), true, said("state.moveUnderAttack")],
  ];
  it.each(cases)("%s", (_name, state, isAttacked, text) => {
    const html = open(state, { isAttacked }).html();
    expect(isOff(html, "descend")).toBe(true);
    expect(html.slice(html.indexOf('data-testid="descend"'))).toContain(text);
  });
});

describe("le serveur refuse après coup : un vrai joueur attaquait", () => {
  it("la fiche se rouvre et dit pourquoi", () => {
    const heard = new Map<string, () => void>();
    const listen: ListenRefusals = (type, listener) => {
      heard.set(type, listener as () => void);
      return () => undefined;
    };
    const opened: (CutOpen | null)[] = [];
    const props: ComponentProps<typeof MapOverlays> = {
      ...mapProps(true),
      state: player(2),
      onRefused: listen,
      thread: { ocean: true, moment: null, endMoment: () => undefined },
      open: null,
      notice: false,
      onOpen: (next) => {
        opened.push(next);
      },
      onMoved: () => undefined,
      onNoticeClose: () => undefined,
    };
    const live = mountLive(MapOverlays, props);
    expect([...heard.keys()]).toEqual(["descend"]);
    heard.get("descend")?.();
    const [asked = null] = opened;
    live.set({ ...props, open: asked });
    const sheets = propsOf(live.tree(), CutSheets);
    if (sheets === null) throw new Error("fiche attendue");
    const html = renderToStaticMarkup(mountLive(CutSheets, sheets).tree() as ReactNode);
    expect(html).toContain(said("state.moveUnderAttack"));
    expect(isOff(html, "descend")).toBe(true);
  });
});
