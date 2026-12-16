/**
 * Ce qu'un APEX voit d'un événement, à l'écran : son nom de terre sur la carte, dans la fiche d'un
 * gisement, dans les alertes, dans un combat et à la une de la Gazette (ADR 0115, décision 5).
 * Une lignée encore sous la mer lit toujours le nom de mer.
 */
import { DAY_MS, createPlayer, gatherOffer, playerDeposits } from "@o27/core";
import type { Battle, Deposit, PlayerState, Report, ZoneEvent } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import { openSession } from "../game/tutorialRun";
import { BattleSheet } from "./BattleSheet";
import { DepositSheet } from "./DepositSheet";
import { EventMarker } from "./EventMarker";
import { GazetteHeadline } from "./GazetteApexes";
import { ScreenNotes } from "./ScreenNotes";

const fr = (key: TextKey): string => translate("fr", key);
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS;
const LANDED = { endsAt: SEASON, place: 3 };
const noop = (): void => undefined;

const sea: PlayerState = {
  ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
  tier: BALANCE.apex.tier,
  zone: 3,
};
const land: PlayerState = { ...sea, apex: LANDED };

function zoneEvent(kind: ZoneEvent["kind"]): ZoneEvent {
  const at = { x: 0, y: 0, zone: 0, radius: 6, roll: 0 };
  return { ...at, id: "e:0:0:1", kind, startsAt: NOW - DAY_MS, endsAt: NOW + DAY_MS };
}

const marker = (state: PlayerState, kind: ZoneEvent["kind"]): string =>
  renderToStaticMarkup(
    createElement(EventMarker, {
      state,
      lang: "fr",
      event: zoneEvent(kind),
      home: { x: 0, y: 0 },
      point: { x: 0.5, y: 0.5 },
      onPick: noop,
    }),
  );

describe("la carte : le repère d'un événement", () => {
  it("un APEX lit le nom de terre, à l'œil et à voix haute", () => {
    const html = marker(land, "eruption");
    expect(html).toContain('aria-label="Éruption volcanique"');
    expect(html).toMatch(/event-tag">Éruption volcanique · /);
    expect(html).not.toContain(fr("event.eruption.name"));
    expect(marker(land, "anoxia")).toContain('aria-label="Nuée de cendres"');
  });

  it("une lignée sous la mer lit le nom de mer", () => {
    const html = marker(sea, "leviathan");
    expect(html).toContain(`aria-label="${fr("event.leviathan.name")}"`);
    expect(html).not.toContain("Grand prédateur");
  });
});

describe("la fiche d'un gisement dans une efflorescence", () => {
  // Le premier gisement en fleur du monde 27 : sa fiche dit le supplément de la récolte.
  const bloomed = playerDeposits(sea, NOW).find(
    (deposit) => gatherOffer(sea, deposit, NOW).bloomPercent > 0,
  );

  const sheet = (state: PlayerState, deposit: Deposit): string =>
    renderToStaticMarkup(
      createElement(DepositSheet, {
        state,
        deposit,
        lang: "fr",
        onClose: noop,
        onOrder: () => true,
      }),
    );

  it("sous la mer, l'efflorescence ; sur la terre ferme, la prairie en fleur", () => {
    expect(bloomed).toBeDefined();
    if (bloomed === undefined) return;
    const seaPercent = gatherOffer(sea, bloomed, NOW).bloomPercent;
    const landPercent = gatherOffer(land, bloomed, NOW).bloomPercent;
    expect(sheet(sea, bloomed)).toContain(fr("label.blooming").replace("{n}", String(seaPercent)));
    const html = sheet(land, bloomed);
    expect(html).toContain(`Prairie en fleur\u00A0: récolte +${String(landPercent)}\u00A0%`);
    expect(html).not.toContain(fr("label.blooming").replace(/ :.*/, ""));
  });
});

describe("les alertes, sous les compteurs", () => {
  const tutorial = {
    session: openSession({ done: new Set(), skipped: new Set() }, 0),
    band: null,
    ring: null,
    skip: noop,
    skipAll: null,
    gotIt: noop,
    start: noop,
    helpOpened: noop,
    reward: null,
  };
  const notes = (state: PlayerState, threat: boolean): string =>
    renderToStaticMarkup(
      createElement(ScreenNotes, {
        t: fr,
        lang: "fr",
        state,
        upcoming: null,
        crisis: null,
        anoxia: threat ? null : zoneEvent("anoxia"),
        threat: threat ? { event: zoneEvent("leviathan"), strikesAt: NOW + DAY_MS } : null,
        tutorial,
        onCalendar: noop,
        onCrisis: noop,
        onEvents: noop,
      }),
    );
  const voice = (text: string): RegExp =>
    new RegExp(`alerts-voice"><p>${text.replace(/[()]/g, "\\$&")}</p>`);

  it("un APEX entend la nuée de cendres et le grand prédateur", () => {
    expect(notes(land, false)).toMatch(voice("Nuée de cendres\u00A0: votre production baisse"));
    expect(notes(land, true)).toMatch(voice("Un grand prédateur tient votre cellule à sa portée"));
  });

  it("sous la mer, la zone sans oxygène et le Léviathan", () => {
    expect(notes(sea, false)).toMatch(voice(fr("state.anoxic")));
    expect(notes(sea, true)).toMatch(voice(fr("state.leviathanNear")));
  });
});

describe("le détail d'un combat contre une garde affaiblie", () => {
  const side = { troops: [], total: 10, lossPercent: 0 };
  const battle: Battle = {
    mine: "attacker",
    attacker: { ...side, lines: [] },
    defender: { ...side, lines: [{ key: "weakened", value: -3, percent: 30 }] },
    attackerWon: true,
    kind: null,
  };
  const report: Report & { readonly battle: Battle } = {
    at: NOW,
    kind: "raid",
    won: true,
    who: "o:12",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    battle,
  };
  const page = (state: PlayerState): string =>
    renderToStaticMarkup(createElement(BattleSheet, { state, lang: "fr", report, onClose: noop }));

  it("un APEX lit que les cendres l'ont affaiblie", () => {
    expect(page(land)).toContain("Affaiblie par les cendres (−30\u00A0%)");
    expect(page(sea)).toContain(fr("battle.line.weakened").replace("{p}", "30"));
  });
});

describe("la une de la Gazette", () => {
  const headline = { kind: "event", event: "leviathan", zone: 1 } as const;
  const une = (landed: boolean): string =>
    renderToStaticMarkup(createElement(GazetteHeadline, { lang: "fr", headline, land: landed }));

  it("un APEX lit sa Gazette depuis la terre ferme", () => {
    expect(une(true)).toContain(
      fillText(fr("land.news.event.leviathan"), { zone: fr("zone.1.name") }),
    );
    expect(une(false)).toContain(fillText(fr("news.event.leviathan"), { zone: fr("zone.1.name") }));
  });
});
