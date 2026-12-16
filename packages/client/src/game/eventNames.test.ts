import { createPlayer } from "@o27/core";
import { ZONE_EVENT_KINDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { landWordKey, strikeNoteKey, zoneEventKeys } from "./eventNames";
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

describe("les mots de la mer, lus depuis la terre ferme (ADR 0115, décision 5)", () => {
  const sea = createPlayer(3, 0, 1000);
  const land = { ...sea, apex: { endsAt: 500, place: 4 } };

  it("sous la mer, chaque mot reste le sien", () => {
    expect(landWordKey(false, "state.anoxic")).toBe("state.anoxic");
    expect(landWordKey(false, "chest.kind.leviathan")).toBe("chest.kind.leviathan");
  });

  it("sur la terre ferme, le mot de terre ; un mot qui n'a pas de forme de terre ne change pas", () => {
    expect(translate("fr", landWordKey(true, "state.leviathanNear"))).toBe(
      "Un grand prédateur tient votre cellule à sa portée",
    );
    expect(translate("en", landWordKey(true, "news.event.anoxia"))).toBe(
      "Ash covers the area: {zone}",
    );
    expect(landWordKey(true, "label.steady")).toBe("label.steady");
  });

  it("la note d'une frappe dit qui a frappé : le Léviathan sous la mer, le grand prédateur sur terre", () => {
    expect(translate("fr", strikeNoteKey(sea, false))).toBe(
      translate("fr", "event.leviathan.struck"),
    );
    expect(translate("fr", strikeNoteKey(land, false))).toBe(
      "Le grand prédateur a frappé votre cellule",
    );
    expect(translate("fr", strikeNoteKey(land, true))).toBe(
      "Vos défenses ont tenu face au grand prédateur",
    );
    // Pendant la sortie des eaux, la lignée est encore sous la mer.
    expect(strikeNoteKey({ ...sea, apex: { endsAt: 5000, place: 0 } }, true)).toBe(
      "event.leviathan.repelled",
    );
  });
});
