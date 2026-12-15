import { createPlayer } from "@o27/core";
import { ZONE_EVENT_KINDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { zoneEventKeys } from "./eventNames";
import { translate } from "./text";

describe("le nom d'un événement de zone (ADR 0115, décision 5)", () => {
  const sea = createPlayer(3, 0, 1000);

  it("sous la mer, et pendant la sortie des eaux, l'événement garde son nom de mer", () => {
    for (const state of [sea, { ...sea, apex: { endsAt: 5000, place: 0 } }]) {
      for (const kind of ZONE_EVENT_KINDS) {
        expect(zoneEventKeys(state, kind)).toEqual({
          name: `event.${kind}.name`,
          text: `event.${kind}.text`,
        });
      }
    }
  });

  it("une lignée sortie des eaux lit le nom de terre", () => {
    const land = { ...sea, apex: { endsAt: 500, place: 4 } };
    expect(translate("fr", zoneEventKeys(land, "eruption").name)).toBe("Éruption volcanique");
    expect(translate("fr", zoneEventKeys(land, "bloom").name)).toBe("Prairie en fleur");
    expect(translate("fr", zoneEventKeys(land, "leviathan").name)).toBe("Grand prédateur");
    expect(translate("en", zoneEventKeys(land, "anoxia").name)).toBe("Ash cloud");
    expect(zoneEventKeys(land, "bloom").text).toBe("event.bloom.landText");
  });
});
