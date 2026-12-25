import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, HumanCard, PlayerState, Report } from "@o27/core";
import { RANKING_IDS, PLAIN_PORTRAIT } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { BattleNames } from "../game/battleReport";
import { BattleSheet } from "./BattleSheet";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const M = 1_000_000;

export const fought: Battle = {
  mine: "attacker",
  attacker: {
    troops: [
      { troop: "hunter", count: 160, each: 20, strong: false, lost: 12 },
      { troop: "toxic", count: 120, each: 4, strong: false, lost: 0 },
    ],
    lines: [],
    total: 3680,
    lossPercent: 8,
    hero: { hero: "heros-helicoprion", level: 12, stars: 3, percent: 12 },
  },
  defender: {
    troops: [{ troop: "guardian", count: 84, each: 5, strong: false, lost: 21 }],
    lines: [{ key: "wall", value: 100, percent: 0, level: 7 }],
    total: 520,
    lossPercent: 25,
    hero: { hero: "heros-limule", level: 9, stars: 2, percent: 8 },
  },
  attackerWon: true,
  kind: null,
};

export const simulated: Battle = {
  ...fought,
  defender: {
    troops: [],
    lines: [{ key: "guard", value: 912, percent: 0 }],
    total: 912,
    lossPercent: null,
  },
};

export function report(extra: Partial<Report> = {}): Report {
  return {
    at: NOW - 60_000,
    kind: "raid",
    won: true,
    who: "o:12",
    sugar: 640 * M,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 12,
    battle: fought,
    ...extra,
  };
}

export function old(extra: Partial<Report> = {}): Report {
  const { battle, ...rest } = report(extra);
  if (battle === undefined) throw new Error("combat attendu");
  return rest;
}

export function human(): HumanCard {
  return {
    slot: 12,
    name: "Ragophe",
    hue: 0,
    tier: 6,
    zone: 0,
    scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
    week: 0,
    contest: 0,
    seenAt: 1,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
  };
}

export function player(): PlayerState {
  return createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
}

export function render(
  shown: Report,
  known = true,
  names?: BattleNames,
  crowd = false,
  patch: Partial<PlayerState> = {},
): string {
  const state: PlayerState = {
    ...player(),
    reports: [shown],
    ...patch,
    ...(crowd ? { crowd: { cards: [human()], taken: {} } } : {}),
  };
  return renderToStaticMarkup(
    createElement(BattleSheet, {
      state,
      lang: "fr",
      report: shown,
      known,
      names,
      onClose: () => undefined,
      onOrder: () => true,
    }),
  );
}
