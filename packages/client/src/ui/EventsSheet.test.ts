import { createPlayer } from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { EventSheet } from "./EventsSheet";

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
