import { raidOffer } from "@o27/core";
import type { HumanIntel, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { FORECAST_ICONS } from "./cutText";
import { FIGHT_SIGNS, FORECAST_LEGEND_ICONS, forecastLegend, sendLegend } from "./forecastLegend";
import type { SendSign } from "./forecastLegend";
import { allied, neighbour, withHuman } from "./neighbours.fixture";
import { rivalFacts } from "./rivalReport";
import { rivalSigns, spyingOn } from "./rivalView";
import { rivalFight } from "./targetForecast";
import { elementTier as tierOf, isVisible } from "./unlock";

describe("le « ? » de la prévision d'un combat (G-60, ADR 0143 point 13)", () => {
  it("nomme chaque icône du verdict, dans la fiche même", () => {
    for (const icon of Object.values(FORECAST_ICONS)) expect(FORECAST_LEGEND_ICONS).toContain(icon);
  });

  const every: readonly SendSign[] = [...FORECAST_LEGEND_ICONS, "double"];

  it("au palier de la chasse : le verdict, les barres, la bulle, l'avantage ; ni « peut-être » ni espion", () => {
    const tier = tierOf("hunt");
    const entries = forecastLegend("fr", tier, every);
    const ids = entries.map((entry) => entry.id);
    expect(ids).toEqual(
      expect.arrayContaining(["won", "beaten", "attack", "defense", "fit", "double"]),
    );
    expect(ids.includes("maybe")).toBe(isVisible("rivals", tier));
    expect(ids.includes("spy")).toBe(isVisible("spy", tier));
    expect(entries.every((entry) => entry.text.length > 0)).toBe(true);
  });

  it("plus loin, l'incertain et l'espion aussi, une fois chacun", () => {
    const ids = forecastLegend("en", 99, every).map((entry) => entry.id);
    expect(ids).toEqual(expect.arrayContaining(["maybe", "spy"]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dans une fiche d'envoi : ses chiffres d'abord, chaque icône une seule fois", () => {
    const ids = sendLegend("fr", 99, ["proteins", "time", "energy"], every).map((one) => one.id);
    expect(ids.slice(0, 4)).toEqual(["proteins", "time", "energy", "cells"]);
    expect(ids).toEqual(expect.arrayContaining(["won", "defense", "double"]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("un envoi sans combat n'explique que ce qu'il montre", () => {
    expect(sendLegend("fr", 99, ["time"], ["cells"]).map((one) => one.id)).toEqual([
      "time",
      "cells",
    ]);
    expect(sendLegend("fr", 99, ["time"], []).map((one) => one.id)).toEqual(["time"]);
  });

  it("« ×2 » a dans la légende la forme qu'il a sur une ligne", () => {
    expect(forecastLegend("fr", 99, ["double"])).toEqual([
      expect.objectContaining({ id: "double", look: "party-counter" }),
    ]);
  });
});

describe("le « ? » d'une fiche ne nomme que ce que cette fiche peut montrer (G-60)", () => {
  const base = allied();
  const state = {
    ...base,
    organelles: { ...base.organelles, receptor: 11 },
    spies: 2,
    spiesAt: base.now,
  };
  const near = neighbour(state);
  const human = withHuman(state, near);
  const REVEAL = BALANCE.rivals.spy.reveal;

  function named(
    level: number,
    { choosing = true, crowd = false, receptor = 11, going = 1, led = false } = {},
    intel: Partial<HumanIntel> = {},
  ): string[] {
    const from = crowd ? human.state : state;
    const rival = crowd ? human.rival : near;
    const seen: PlayerState = {
      ...from,
      organelles: { ...from.organelles, receptor },
      ...(level > 0 && {
        spiedUntil: { [rival.id]: from.now + 3_600_000 },
        spyLevels: { [rival.id]: level },
      }),
      ...(crowd &&
        level > 0 && {
          intel: {
            [rival.id]: {
              at: from.now,
              level,
              total: 0,
              sugar: 0,
              bricks: 0,
              proteins: 0,
              defense: 40,
              troopsLow: 85,
              troopsHigh: 115,
              troops: null,
              shieldUntil: 0,
              ...intel,
            },
          },
        }),
    };
    const report = rivalFacts(seen, "fr", rival, raidOffer(seen, rival, seen.now));
    const guard = rivalFight(seen, rival).guard;
    const signs = rivalSigns(rival, spyingOn(seen, rival), guard, { choosing, going, led });
    const trip = choosing ? (["time", "energy"] as const) : [];
    return sendLegend("fr", 9, trip, signs, report).map((one) => one.id);
  }

  it("un autre joueur : « Juste assez », jamais « ×2 », ni vainqueur, ni bulle", () => {
    const never = ["double", "won", "beaten", "strike"];
    const unknown = named(0, { crowd: true });
    expect(unknown).toEqual(["time", "energy", "cells", "spy", "fit"]);
    const known = named(9, { crowd: true });
    expect(known).toEqual(
      expect.arrayContaining(["attack", "defense", "maybe", "fit", "loot", "level"]),
    );
    for (const icon of never) {
      expect(unknown).not.toContain(icon);
      expect(known).not.toContain(icon);
    }
  });

  it("un autre joueur, sans Récepteurs : l'œil n'est nommé que si le verdict le montre", () => {
    const blind = { crowd: true, receptor: 0 };
    expect(named(0, { ...blind, going: 0 })).toEqual(["time", "energy", "cells", "fit"]);
    expect(named(0, { ...blind, going: 24 })).toEqual(["time", "energy", "cells", "spy", "fit"]);
    expect(named(0, { crowd: true, going: 0 })).toContain("spy");
  });

  it("un autre joueur sans rapport : les épées de la rangée des héros sont nommées, une fois", () => {
    const attacks = (led: boolean): number =>
      named(0, { crowd: true, led }).filter((id) => id === "attack").length;
    expect(attacks(true)).toBe(1);
    expect(attacks(false)).toBe(0);
    expect(named(0, { crowd: true, choosing: false, led: true })).not.toContain("attack");
    expect(named(9, { crowd: true, led: true }).filter((id) => id === "attack")).toHaveLength(1);
  });

  it("un rival simulé : les ressources du rapport, et « ×2 » seulement quand il compte", () => {
    const some = named(REVEAL.available);
    expect(some).toEqual(expect.arrayContaining(["sugar", "bricks", "proteins", "maybe", "spy"]));
    expect(some).not.toContain("double");
    expect(named(REVEAL.troopsRough)).toContain("double");
    const all = named(11);
    expect(all).not.toContain("maybe");
    expect(all).toEqual(expect.arrayContaining(["won", "beaten", "fit", "strike", "level"]));
  });

  it("une fiche bloquée ou en marche ne nomme ni verdict, ni trajet, ni énergie", () => {
    expect(named(0, { choosing: false })).toEqual(["defense", "spy"]);
    expect(named(0, { choosing: false, crowd: true })).toEqual(["spy"]);
  });

  it("une proie : ni « Incertain » ni espion", () => {
    expect(FIGHT_SIGNS).not.toContain("maybe");
    expect(FIGHT_SIGNS).not.toContain("spy");
  });
});
