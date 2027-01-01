import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  descentOffer,
  nearestFree,
  playerCell,
  partyOf,
  reachableDeposits,
} from "@o27/core";
import type { Escort, OceanCell, PlayerState, Report } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { amountLabel } from "../game/cellFacts";
import { mountLive } from "../game/liveHooks.fixture";
import type { DescentRefused } from "../game/move";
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

function open(state: PlayerState, more: { lang?: Lang; refused?: DescentRefused } = {}) {
  const sent: Order[] = [];
  const went: OceanCell[] = [];
  const closed = vi.fn();
  const props: ComponentProps<typeof MigrateSheet> = {
    state,
    lang: "fr",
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

const REPORT: Report = {
  ...{ at: NOW, kind: "defense", won: true, who: "o:9" },
  ...{ sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 },
};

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

  it("plus haut, les deux boutons ; ce qu'on trouve en bas, et que c'est gratuit, à la confirmation", () => {
    const sheet = open(player(2));
    const below = said("label.descendText").replace("{zone}", said("zone.1.name"));
    expect(isOff(sheet.html(), "descend")).toBe(false);
    expect(mains(sheet.html())).toBe(1);
    expect(sheet.html()).not.toContain(below);
    sheet.ask();
    expect(sheet.html()).toContain(below);
  });

  it("elle se pose à droite sur un écran large (G-16)", () => {
    expect(open(player(2)).html()).toContain('class="veil veil-bottom sheet-side"');
  });

  it("ses phrases sont dans la police du texte, jamais dans celle des chiffres (G-39)", () => {
    for (const zone of [2, 3]) {
      const attack = { shieldUntil: 0, nextRaidAt: NOW + 60_000, nightStart: null };
      expect(open(player(zone, attack)).html()).not.toContain("sheet-building");
    }
  });

  it("le prix pour remonter dit le nom de chaque ressource, et ce qui manque en corail", () => {
    const poor = { sugar: 0, bricks: 0, proteins: 0 };
    for (const [resources, missing] of [
      [player(2).resources, 0],
      [poor, 3],
    ] as const) {
      const state = player(2, { resources });
      const sheet = open(state);
      sheet.ask();
      const price = descentOffer(state)?.riseCost;
      if (price === undefined) throw new Error("prix attendu");
      for (const id of RESOURCE_IDS) {
        const said = missing > 0 ? "missing.amount" : "fact.amount";
        expect(sheet.html()).toContain(`aria-label="${amountLabel("fr", id, price[id], said)}"`);
      }
      expect(sheet.html().split("is-missing")).toHaveLength(missing + 1);
    }
  });

  it("tout en haut des eaux, on ne remonte plus, mais on peut redescendre", () => {
    const html = open(player(3)).html();
    expect(has(html, "migrate-send")).toBe(false);
    expect(isOff(html, "descend")).toBe(false);
  });

  it("en anglais aussi", () => {
    const sheet = open(player(2), { lang: "en" });
    sheet.ask();
    expect(sheet.html()).toContain(
      said("label.descendText", "en").replace("{zone}", said("zone.1.name", "en")),
    );
  });

  it("le nom de la zone s'écrit dans la phrase (G-36)", () => {
    const titles = (zone: number, lang: Lang): readonly (string | undefined)[] => {
      const sheet = open(player(zone), { lang });
      const title = (): string | undefined => /<h2[^>]*>([^<]*)</.exec(sheet.html())?.[1];
      const rise = title();
      sheet.ask();
      return [rise, title()];
    };
    expect(titles(2, "fr")).toEqual([
      "Remonter vers la zone éclairée",
      "Redescendre vers la zone de minuit",
    ]);
    expect(titles(1, "fr")[1]).toBe("Redescendre vers les abysses");
    expect(titles(2, "en")).toEqual(["Rise to the sunlight zone", "Go down to the midnight zone"]);
    expect(open(player(2)).html()).toContain("Zone épipélagique · ");
    expect(open(player(2), { lang: "en" }).html()).toContain("Epipelagic zone · ");
  });

  it("un premier toucher demande confirmation, avec le prix pour remonter ; rien n'est envoyé (F-13)", () => {
    const sheet = open(player(2));
    sheet.ask();
    const html = sheet.html();
    expect(html).toContain(said("label.descendToZone").replace("{zone}", said("zone.1.toward")));
    expect(html).toContain(said("label.descendSure"));
    expect(html).toContain('class="costs"');
    expect(has(html, "migrate-send")).toBe(false);
    expect(mains(html)).toBe(1);
    expect(sheet.sent).toEqual([]);
    sheet.stay();
    expect(has(sheet.html(), "migrate-send")).toBe(true);
    expect(sheet.sent).toEqual([]);
  });

  it("devant « Redescendre », le retour vaut « Rester ici » (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const sheet = open(player(2));
    sheet.ask();
    expect(has(sheet.html(), "descend-confirm")).toBe(true);
    device.back();
    expect(has(sheet.html(), "descend-confirm")).toBe(false);
    expect(has(sheet.html(), "migrate-send")).toBe(true);
    expect(sheet.sent).toEqual([]);
    expect(sheet.closed).not.toHaveBeenCalled();
  });

  it("la confirmation dit qu'on perd la case où l'on s'est déplacé (F-13)", () => {
    const home = playerCell(player(2));
    const place = nearestFree(player(2), { x: home.x + 9, y: home.y }, NOW);
    for (const lang of ["fr", "en"] as const) {
      const asked = (state: PlayerState): string => {
        const sheet = open(state, { lang });
        expect(sheet.html()).not.toContain(said("label.descendPlace", lang));
        sheet.ask();
        return sheet.html();
      };
      expect(asked(player(2, { place }))).toContain(said("label.descendPlace", lang));
      expect(asked(player(2))).not.toContain(said("label.descendPlace", lang));
    }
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
  const escort: Escort = {
    attack: "00000000-0000-4000-8000-000000000001",
    ...{ slot: 5, party: partyOf({ hunter: 1 }), losses: partyOf({}), held: false },
    ...{ startedAt: NOW, arrivesAt: NOW + 3_600_000, returnsAt: null },
  };
  const cases: readonly [string, PlayerState, string][] = [
    ["des cellules dehors", gathering(), said("state.migrateBusy")],
    ["des renforts chez un allié", player(2, { escort }), said("state.busyHelping")],
    ["un trajet en cours", player(2, { move: trip }), said("state.moving")],
    [
      "la sortie des eaux",
      player(3, { apex: { endsAt: NOW + 60_000, place: 0 } }),
      said("state.descendLeaving"),
    ],
  ];
  it("un refus prend la place de ce qu'on trouve là-haut, pour tenir dans le demi-écran (G-16)", () => {
    expect(open(player(2)).html()).toContain(said("label.migrateText"));
    expect(open(player(2, { move: trip })).html()).not.toContain(said("label.migrateText"));
    expect(open(player(2, { escort })).html()).not.toContain(said("label.migrateText"));
  });

  it("celui de « Remonter » est sous « Remonter », avant « Redescendre »", () => {
    const html = open(player(2, { move: trip })).html();
    const at = (id: string): number => html.indexOf(`data-testid="${id}"`);
    expect(at("migrate-status")).toBeGreaterThan(at("migrate-send"));
    expect(at("descend")).toBeGreaterThan(at("migrate-status"));
  });

  it.each(cases)("%s", (_name, state, text) => {
    const html = open(state).html();
    expect(isOff(html, "descend")).toBe(true);
    expect(html.slice(html.indexOf('data-testid="descend"'))).toContain(text);
  });
});

describe("une attaque simulée annoncée (ADR 0243)", () => {
  it("« Remonter » s'éteint aussi, et dit pourquoi", () => {
    const state = player(1, { shieldUntil: 0, nextRaidAt: NOW + 60_000, nightStart: null });
    const html = open(state).html();
    expect(isOff(html, "migrate-send")).toBe(true);
    expect(html.split(said("state.moveUnderAttack"))).toHaveLength(3);
    expect(isOff(open(player(1)).html(), "migrate-send")).toBe(false);
  });
});

function gathering(): PlayerState {
  const calm = advance(player(2, { troops: { ...player(2).troops, hunter: 60 } }), NOW).state;
  const [deposit] = reachableDeposits(calm);
  if (deposit === undefined) throw new Error("gisement attendu");
  const sent = applyOrder(calm, { type: "gather", deposit: deposit.id }, NOW);
  if (!sent.ok) throw new Error(sent.error);
  return sent.state;
}

describe("le serveur refuse après coup (F-05, G-18)", () => {
  const page = { covered: false, look: [] as (() => void)[] };

  beforeEach(() => {
    Object.assign(page, { covered: false, look: [] });
    vi.stubGlobal("document", { querySelector: () => (page.covered ? {} : null), body: {} });
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(readonly look: () => void) {}
        observe(): void {
          page.look.push(this.look);
        }
        disconnect(): void {
          page.look = page.look.filter((look) => look !== this.look);
        }
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function overMap(state = player(2), hidden = false) {
    const heard = new Map<string, (order: Order, code: string | null) => void>();
    const listen: ListenRefusals = (type, listener) => {
      heard.set(type, listener as (order: Order, code: string | null) => void);
      return () => undefined;
    };
    let opened: CutOpen | null = null;
    let times = 0;
    let props: ComponentProps<typeof MapOverlays> = {
      ...mapProps(true, hidden),
      state,
      onRefused: listen,
      thread: { ocean: true, moment: null, endMoment: () => undefined },
      open: null,
      notice: false,
      onOpen: (next) => {
        opened = next;
        times += next === null ? 0 : 1;
      },
      onMoved: () => undefined,
      onNoticeClose: () => undefined,
    };
    const live = mountLive(MapOverlays, props);
    const become = (more: Partial<typeof props>): void => {
      props = { ...props, ...more };
      live.set(props);
    };
    const sheets = () => {
      live.tree();
      become({ open: opened });
      return propsOf(live.tree(), CutSheets);
    };
    return {
      ...{ heard, become, sheets },
      confirm: () => propsOf(live.tree(), CutSheets)?.onOrder({ type: "descend", zone: 1 }),
      times: () => times,
      refuse: (code: string | null) => {
        heard.get("descend")?.({ type: "descend", zone: 1 }, code);
        live.tree();
      },
      cover: (covered: boolean) => {
        page.covered = covered;
        for (const look of page.look) look();
        live.tree();
      },
      html: () => {
        const shown = sheets();
        if (shown === null) return "";
        return renderToStaticMarkup(mountLive(CutSheets, shown).tree() as ReactNode);
      },
    };
  }

  it("un vrai joueur attaquait : la fiche se rouvre et dit pourquoi", () => {
    const map = overMap();
    expect([...map.heard.keys()]).toEqual(["descend"]);
    map.refuse("underAttack");
    expect(map.html()).toContain(said("state.moveUnderAttack"));
    expect(isOff(map.html(), "descend")).toBe(true);
  });

  it("refusé pour une attaque, entendu après son combat : la fiche ne parle plus d'attaque", () => {
    const map = overMap();
    map.become({ open: { type: "rise" } });
    map.confirm();
    const reports = [{ ...REPORT, at: NOW + 30_000 }];
    map.become({ open: null, state: player(2, { now: NOW + 60_000, reports }) });
    map.refuse("underAttack");
    expect(map.html()).not.toContain(said("state.moveUnderAttack"));
    expect(map.html()).toContain(said("state.descendLost"));
    expect(isOff(map.html(), "descend")).toBe(false);
  });

  it("refusé pendant que la carte est cachée, il se dit au retour sur la carte, une seule fois", () => {
    const map = overMap(player(2), true);
    map.refuse("underAttack");
    expect(map.html()).toBe("");
    map.become({ hidden: false });
    expect(map.html()).toContain(said("state.moveUnderAttack"));
    map.sheets()?.onOpen(null);
    expect(map.html()).toBe("");
    map.become({ hidden: true });
    map.become({ hidden: false });
    expect(map.html()).toBe("");
    expect(map.times()).toBe(1);
  });

  it("refusé pendant qu'une autre fiche est ouverte, il attend sa fermeture (G-18)", () => {
    const map = overMap();
    page.covered = true;
    map.refuse("underAttack");
    map.cover(true);
    expect(map.times()).toBe(0);
    map.cover(false);
    expect(map.html()).toContain(said("state.moveUnderAttack"));
  });

  it("une nouvelle descente demandée entre-temps efface le refus d'avant", () => {
    const map = overMap();
    map.become({ open: { type: "rise" } });
    page.covered = true;
    map.refuse("underAttack");
    map.confirm();
    map.cover(false);
    expect(map.times()).toBe(0);
  });

  it("le serveur refuse pour des cellules dehors : la fiche ne parle pas d'attaque", () => {
    const map = overMap(gathering());
    map.refuse("busy");
    expect(map.html()).toContain(said("state.migrateBusy"));
    expect(map.html()).not.toContain(said("state.moveUnderAttack"));
  });

  it("un refus sans raison connue ne parle pas d'attaque, et le bouton reste allumé", () => {
    for (const code of [null, "otherZone", "un-code-de-demain"]) {
      const map = overMap();
      map.refuse(code);
      expect(map.html(), String(code)).toContain(said("state.descendLost"));
      expect(map.html()).not.toContain(said("state.moveUnderAttack"));
      expect(isOff(map.html(), "descend")).toBe(false);
    }
  });

  it("déjà tout en bas : rien à rouvrir", () => {
    const map = overMap(player(0));
    map.refuse("deepest");
    expect(map.times()).toBe(0);
  });

  it("le combat arrivé dans la partie reprise lève le refus", () => {
    const refused = { code: "underAttack", at: NOW };
    const fought = (at: number, kind: "defense" | "raid") =>
      open(player(2, { reports: [{ ...REPORT, at, kind }] }), { refused }).html();
    expect(isOff(fought(NOW - 1, "defense"), "descend")).toBe(true);
    expect(isOff(fought(NOW + 1, "raid"), "descend")).toBe(true);
    expect(isOff(fought(NOW + 1, "defense"), "descend")).toBe(false);
    expect(fought(NOW + 1, "defense")).toContain(said("state.descendLost"));
  });
});
