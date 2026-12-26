import { DAY_MS, MICRO, advance, createPlayer } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, REWARD_CHEST_KINDS, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  CUES,
  MAX_CUES_AT_ONCE,
  SAME_CUE_GAP_S,
  cuesOf,
  eventCue,
  mayPlay,
  musicMoment,
  revealCue,
  watchCues,
  watchOf,
} from "./soundCues";
import type { Watch } from "./soundCues";
import { ordered, splicer, transform } from "./splice.fixture";
import { revealFor } from "../ui/reveals.fixture";

const SEASON = 1_800_000_000_000;
const WARNING_MS = BALANCE.rivals.incoming.warningMinutes * 60_000;

function player(day = 1): PlayerState {
  return createPlayer(7, SEASON, SEASON + (day - 1) * DAY_MS + 3_600_000, {
    worldSeed: 27,
    slot: 4,
  });
}

const quiet: Watch = { births: 0, danger: false, day: 3, asleep: false };

describe("le son d'une capsule ouverte (G-22)", () => {
  it("des essences, un héros débloqué, un héros déjà à vous ne sonnent pas pareil", () => {
    expect(revealCue(revealFor("rare", "cells"))).toBe("harvest");
    expect(revealCue(revealFor("mythic", "new"))).toBe("win");
    expect(revealCue(revealFor("rare", "formed"))).toBe("win");
    expect(revealCue(revealFor("rare", "double"))).toBe("reward");
  });
});

describe("le son d'un événement (ADR 0071)", () => {
  const troops = player().troops;
  const opened = (auto: boolean): GameEvent => ({
    type: "rewardOpened",
    at: 0,
    kind: REWARD_CHEST_KINDS[0],
    level: 1,
    loot: { sugar: 1, bricks: 0, proteins: 0, energy: 0, boosts: 0 },
    auto,
  });

  it("une chasse gagnée sonne la réussite, une chasse perdue l'échec", () => {
    const hunt = (won: boolean): GameEvent => ({
      type: "huntResolved",
      at: 0,
      won,
      struck: false,
      losses: troops,
    });
    expect(eventCue(hunt(true))).toBe("win");
    expect(eventCue(hunt(false))).toBe("lose");
  });

  it("une récolte trop petite et un coffre ouvert tout seul passent en silence", () => {
    expect(eventCue({ type: "harvested", at: 0, amount: MICRO })).toBe("harvest");
    expect(eventCue({ type: "harvested", at: 0, amount: MICRO - 1 })).toBeNull();
    expect(eventCue(opened(false))).toBe("reward");
    expect(eventCue(opened(true))).toBeNull();
  });

  it("un rang de cellules filles acquis sonne comme une recherche finie (G-22)", () => {
    expect(eventCue({ type: "troopRankDone", at: 0, rank: 3 })).toBe("buildDone");
  });

  it("une étoile acquise sonne la récompense (G-22, ADR 0173)", () => {
    const hero = "heros-limule";
    expect(eventCue({ type: "heroStarred", at: 0, hero, stars: 1, cells: 10, amber: 20 })).toBe(
      "reward",
    );
  });

  it("un chantier fini a son son ; un départ annulé n'en a pas", () => {
    const organelle = ORGANELLE_IDS[0];
    expect(eventCue({ type: "constructionDone", at: 0, organelle, level: 2 })).toBe("buildDone");
    expect(eventCue({ type: "tierReached", at: 0, tier: 3 })).toBe("reward");
    expect(eventCue({ type: "huntCancelled", at: 0, returnsAt: 1 })).toBeNull();
  });
});

describe("une salve d'événements", () => {
  it("chaque son une fois, le plus important d'abord, deux au plus", () => {
    const found = cuesOf(["click", "buildDone", null, "buildDone", "incoming", "harvest"]);
    expect(found).toEqual(["incoming", "buildDone"]);
    expect(found.length).toBe(MAX_CUES_AT_ONCE);
    expect(cuesOf([null, null])).toEqual([]);
  });

  it("l'ordre des sons met les alertes devant les gestes", () => {
    expect(CUES.indexOf("incoming")).toBeLessThan(CUES.indexOf("win"));
    expect(CUES.indexOf("win")).toBeLessThan(CUES.indexOf("click"));
  });
});

describe("ce que le son surveille dans l'état", () => {
  it("un joueur neuf : ni production, ni danger, ni nuit, au jour 1", () => {
    expect(watchOf(player())).toEqual({ births: 0, danger: false, day: 1, asleep: false });
  });

  it("le jour reste dans la saison", () => {
    expect(watchOf(player(40)).day).toBe(SEASON_DAYS);
    expect(watchOf(player(12)).day).toBe(12);
  });

  it("une attaque proche n'alerte que si les rivaux sont débloqués", () => {
    const base = player(5);
    const raid = { ...base, nextRaidAt: base.now + WARNING_MS / 2 };
    expect(watchOf({ ...raid, tier: 0 }).danger).toBe(false);
    expect(watchOf({ ...raid, tier: 5 }).danger).toBe(true);
    expect(watchOf({ ...raid, tier: 5, nextRaidAt: base.now + WARNING_MS * 3 }).danger).toBe(false);
  });

  it("des cellules en production", () => {
    const base = player();
    const training = { troop: "hunter", remaining: 2, nextAt: base.now + 1000 } as const;
    expect(watchOf({ ...base, training }).births).toBe(2);
    const paid = { sugar: 0, bricks: 0, proteins: 0 };
    const trainingQueue = [{ troop: "armored", count: 3, paid }] as const;
    expect(watchOf({ ...base, training, trainingQueue }).births).toBe(5);
  });

  it("une transformation lancée sonne `recruit`, des cellules prêtes sonnent `ready` (G-22)", () => {
    const before = splicer({ hunter: 5 });
    const after = ordered(before, [transform("hunter", "toxic", 5)]);
    expect(watchCues(watchOf(before), watchOf(after))).toEqual(["recruit"]);
    expect(watchCues(watchOf(after), watchOf(before))).not.toContain("recruit");
    const { events } = advance(after, after.now + 2 * DAY_MS);
    const ready = events.filter((event) => event.type === "troopSpliced").map(eventCue);
    expect(new Set(ready)).toEqual(new Set(["ready"]));
  });

  it("la nuit protégée endort la musique", () => {
    const base = player(3);
    const minute = Math.floor((base.now % DAY_MS) / 60_000) - 10;
    expect(watchOf({ ...base, nightStart: minute, nightOffUntil: 0 }).asleep).toBe(true);
  });
});

describe("les sons qui viennent d'un changement de l'état", () => {
  it("le danger qui arrive sonne le cor, une fois", () => {
    const danger = { ...quiet, danger: true };
    expect(watchCues(quiet, danger)).toEqual(["incoming"]);
    expect(watchCues(danger, danger)).toEqual([]);
  });

  it("la fin de saison prévient en passant l'avant-dernier jour", () => {
    expect(
      watchCues({ ...quiet, day: SEASON_DAYS - 2 }, { ...quiet, day: SEASON_DAYS - 1 }),
    ).toEqual(["season"]);
    expect(watchCues({ ...quiet, day: SEASON_DAYS - 1 }, { ...quiet, day: SEASON_DAYS })).toEqual(
      [],
    );
  });

  it("une production qui commence", () => {
    expect(watchCues(quiet, { ...quiet, births: 1 })).toEqual(["recruit"]);
    // Un lot de plus derrière celui qui naît s'entend aussi ; une naissance, non.
    expect(watchCues({ ...quiet, births: 3 }, { ...quiet, births: 5 })).toEqual(["recruit"]);
    expect(watchCues({ ...quiet, births: 1 }, quiet)).toEqual([]);
  });
});

describe("le moment de la musique", () => {
  it("la menace passe avant la nuit, la nuit avant la carte", () => {
    expect(musicMoment({ ...quiet, danger: true, asleep: true }, "map")).toBe("danger");
    expect(musicMoment({ ...quiet, asleep: true }, "map")).toBe("rest");
    expect(musicMoment(quiet, "map")).toBe("map");
    expect(musicMoment(quiet, "cell")).toBe("calm");
  });
});

describe("un effet peut-il jouer ?", () => {
  const on = { on: true, music: 0.35, effects: 0.6 };
  it("le son activé, les effets audibles, le moteur en marche, pas de rafale", () => {
    expect(mayPlay(on, true, 1)).toBe(true);
    expect(mayPlay({ ...on, on: false }, true, 1)).toBe(false);
    expect(mayPlay({ ...on, effects: 0 }, true, 1)).toBe(false);
    expect(mayPlay(on, false, 1)).toBe(false);
    expect(mayPlay(on, true, SAME_CUE_GAP_S / 2)).toBe(false);
    expect(mayPlay(on, true, SAME_CUE_GAP_S)).toBe(true);
  });
});

describe("le demi-tour du rival annoncé (ADR 0105, charte G-22)", () => {
  it("sonne comme un rapport qui revient", () => {
    expect(eventCue({ type: "attackTurnedBack", at: 0, rival: "o:12", reason: "night" })).toBe(
      "report",
    );
  });
});
