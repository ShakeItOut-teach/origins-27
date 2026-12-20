import { createPlayer, playerCell, visibleEvents } from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { depthFact, eventsLegend, leftFact, whereFact } from "../game/eventFacts";
import { translate } from "../game/text";
import { EventSheet, EventsSheet } from "./EventsSheet";

const HOUR = 3_600_000;

function sheet(state: PlayerState, kind: ZoneEvent["kind"]): string {
  const event: ZoneEvent = {
    id: "e:0:0:1",
    kind,
    x: 0,
    y: 0,
    zone: 0,
    radius: 6,
    startsAt: state.now - HOUR,
    endsAt: state.now + HOUR,
    roll: 0,
  };
  return renderToStaticMarkup(
    createElement(EventSheet, {
      state,
      lang: "fr",
      event,
      onClose: () => undefined,
      onOrder: () => true,
    }),
  );
}

describe("la fiche d'un événement, sous la mer et sur la terre ferme (ADR 0115)", () => {
  const sea = createPlayer(3, 0, 10 * HOUR);
  const land: PlayerState = { ...sea, apex: { endsAt: HOUR, place: 2 } };

  it("ses icônes ont leur « ? » (G-60)", () => {
    expect(sheet(sea, "eruption")).toContain('data-testid="event-legend"');
  });

  it("sous la mer, l'éruption garde son nom de mer", () => {
    const html = sheet(sea, "eruption");
    expect(html).toContain(translate("fr", "event.eruption.name"));
    expect(html).not.toContain("volcanique");
  });

  it("un APEX lit le nom de terre, et le texte de terre", () => {
    const html = sheet(land, "eruption");
    expect(html).toContain("Éruption volcanique");
    expect(html).not.toContain(translate("fr", "event.eruption.name"));
    expect(html).not.toContain(translate("fr", "event.eruption.text"));
    expect(sheet(land, "leviathan")).toContain("Grand prédateur");
  });
});

describe("les événements en icônes et en chiffres (G-60)", () => {
  const state = createPlayer(3, 0, 10 * HOUR);
  const at = (x: number, y: number): ZoneEvent => ({
    id: `e:${String(x)}:${String(y)}:1`,
    kind: "bloom",
    x,
    y,
    zone: 0,
    radius: 2,
    startsAt: state.now - HOUR,
    endsAt: state.now + 2 * HOUR,
    roll: 0,
  });
  const home = playerCell(state);

  it("la profondeur, la distance et le temps : une icône, un chiffre ; la phrase à voix haute", () => {
    const far = at(home.x + 9, home.y);
    expect(depthFact("fr", far).parts[0]?.icon).toEqual({ kind: "line", name: "depth" });
    expect(depthFact("fr", far).label).toMatch(/^Profondeur\u00A0: [\d\s\u202F]+ m$/u);
    const where = whereFact(state, "fr", far);
    expect(where.parts).toEqual([
      { icon: { kind: "line", name: "route" }, text: String(where.label.match(/\d+/)?.[0]) },
    ]);
    expect(where.label).toMatch(/^à \d+ cases$/);
    expect(leftFact("fr", 2 * HOUR).label).toBe(
      `Fin dans ${leftFact("fr", 2 * HOUR).parts[0]?.text ?? ""}`,
    );
  });

  it("dans l'événement : votre cellule, sans chiffre", () => {
    const here = whereFact(state, "fr", at(home.x, home.y));
    expect(here).toEqual({
      label: "vous y êtes",
      parts: [{ icon: { kind: "line", name: "cell" } }],
    });
  });

  it("la légende nomme ces icônes une fois chacune, et aucune autre", () => {
    const ids = eventsLegend(state, "fr", [at(home.x + 9, home.y), at(home.x + 12, home.y)]).map(
      (entry) => entry.id,
    );
    expect(ids).toEqual(["depth", "route", "time"]);
    expect(eventsLegend(state, "fr", [])).toEqual([]);
  });

  it("le trajet y dit le chemin jusqu'à l'événement, pas les trajets de l'océan", () => {
    const route = eventsLegend(state, "fr", [at(home.x + 9, home.y)]).find(
      (entry) => entry.id === "route",
    );
    expect(route?.text).toBe(translate("fr", "legend.eventTrip"));
  });

  it("la liste : le nom et la zone écrits, le reste en icônes ; un « ? » fermé", () => {
    // Le premier jour de la saison où un événement brille dans la première zone.
    const busy =
      Array.from({ length: 27 * 24 }, (_, hour) => ({
        ...createPlayer(3, 0, hour * HOUR),
        tier: 20,
      })).find((one) => visibleEvents(one).some((event) => event.zone === 0)) ?? state;
    const html = renderToStaticMarkup(
      createElement(EventsSheet, { state: busy, lang: "fr", onClose: () => undefined }),
    );
    expect(html).toContain("event-row");
    expect(html).not.toContain(" · ");
    expect(html).toContain('data-icon="depth"');
    expect(html).toContain('data-testid="events-legend"');
  });
});
