import { DAY_MS, createPlayer, nextOpening } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { openSession } from "../game/tutorialRun";
import { ResourceSheet } from "./ResourceSheet";
import { eventsNote } from "../game/startReserve";
import { EventsBody, ScreenNotes } from "./ScreenNotes";

const SEASON = 1_800_000_000_000;
const LAST = BALANCE.startReserve.lastDay;

/** Une cellule qui produit du sucre et des briques, à midi du jour `day`. */
function producer(day: number): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + (day - 1) * DAY_MS + DAY_MS / 2, {
    worldSeed: 27,
    slot: 4,
  });
  return { ...base, tier: 4, organelles: { ...base.organelles, mitochondrion: 3, ribosome: 2 } };
}

const sheet = (state: PlayerState, id: "sugar" | "proteins"): string =>
  renderToStaticMarkup(
    createElement(ResourceSheet, { state, lang: "fr", id, onClose: () => undefined }),
  );

type Notes = Parameters<typeof ScreenNotes>[0];
const notes = (state: PlayerState, upcoming: Notes["upcoming"] = null): Notes => ({
  t: (key: TextKey) => translate("fr", key),
  lang: "fr",
  state,
  upcoming,
  crisis: null,
  anoxia: null,
  threat: null,
  tutorial: {
    session: openSession({ done: new Set(), skipped: new Set() }, 0),
    band: null,
    ring: null,
    skip: () => undefined,
    skipAll: null,
    refuseAll: () => undefined,
    gotIt: () => undefined,
    learned: () => undefined,
    left: () => undefined,
    start: () => undefined,
    helpOpened: () => undefined,
    reward: null,
  },
  onCalendar: () => undefined,
  onCrisis: () => undefined,
  onEvents: () => undefined,
});
/** Ce que montre le repère des événements une fois ouvert. */
const noteOf = (props: Notes) => eventsNote(props.state, props.lang);
const opened = (props: Notes): string => {
  const note = noteOf(props);
  return note === null
    ? ""
    : renderToStaticMarkup(createElement(EventsBody, { reserveEnd: note.reserveEnd, props }));
};

describe("la réserve de départ dans la fiche d'une ressource (ADR 0141, RD-01)", () => {
  it("la fiche du sucre la dit jusqu'au dernier jour, plus le lendemain", () => {
    expect(sheet(producer(2), "sugar")).toContain('data-testid="resource-start-reserve"');
    expect(sheet(producer(LAST), "sugar")).toContain("jusqu’à la fin du jour");
    expect(sheet(producer(LAST + 1), "sugar")).not.toContain("resource-start-reserve");
  });

  it("la fiche des protéines, qui ne se produisent pas, n'en dit rien", () => {
    expect(sheet(producer(2), "proteins")).not.toContain("resource-start-reserve");
  });
});

describe("l'annonce de la veille, dans le repère des événements (ADR 0141, RD-01)", () => {
  it("le dernier jour de la réserve de départ, le repère existe, s'ouvre de lui-même et l'annonce", () => {
    const props = notes(producer(LAST));
    expect(renderToStaticMarkup(createElement(ScreenNotes, props))).toContain(
      'data-testid="rail-events"',
    );
    expect(noteOf(props)?.wake).toBe(true);
    expect(opened(props)).toMatch(/<p[^>]*data-testid="reserve-end-notice"/);
    expect(opened(props)).toContain("Demain, votre réserve revient à sa taille ordinaire.");
  });

  it("avec une ouverture à venir, l'annonce passe devant, et l'ouverture reste", () => {
    const state = { ...producer(LAST), tier: 6 };
    const html = opened(notes(state, nextOpening(state)));
    expect(html).toContain('data-testid="season-next"');
    expect(html.indexOf("reserve-end-notice")).toBeLessThan(
      html.indexOf('data-testid="season-next"'),
    );
  });

  it("les autres jours, aucune annonce, et le repère ne s'ouvre pas de lui-même", () => {
    for (const day of [LAST - 1, LAST + 1]) {
      expect(noteOf(notes(producer(day)))).toBeNull();
    }
    const state = { ...producer(LAST - 1), tier: 6 };
    expect(noteOf(notes(state))?.wake).toBe(false);
    expect(opened(notes(state))).not.toContain("reserve-end-notice");
  });
});

describe("le calendrier et les événements, par le repère du haut (ADR 0172)", () => {
  const at = (tier: number): PlayerState => ({ ...producer(LAST + 1), tier });

  it("le repère du haut s'appelle Calendrier dès que le calendrier est ouvert, pas avant", () => {
    expect(noteOf(notes(at(5)))).toBeNull();
    const html = renderToStaticMarkup(createElement(ScreenNotes, notes(at(6))));
    expect(html).toContain('data-testid="rail-events"');
    expect(opened(notes(at(6)))).toMatch(/data-testid="season-next"[^>]*><strong>Calendrier</);
    const nameOf = (state: PlayerState): string | undefined =>
      /data-testid="rail-events" aria-label="([^"]*)"/.exec(
        renderToStaticMarkup(createElement(ScreenNotes, notes(state))),
      )?.[1];
    expect(nameOf(at(6))).toBe("Calendrier");
    expect(nameOf(producer(LAST))).toBe(translate("fr", "rail.events"));
    expect(nameOf(producer(LAST))).not.toBe("Calendrier");
  });

  it("les événements ont leur bouton dès qu'ils sont ouverts, pas avant", () => {
    expect(opened(notes(at(8)))).not.toContain("events-open");
    expect(opened(notes(at(9)))).toMatch(/data-testid="events-open"[^>]*><strong>Événements</);
  });
});
