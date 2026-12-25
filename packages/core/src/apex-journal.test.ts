// Chaque APEX est inscrit au journal du serveur, la Gazette (cahier du 14/12, plan BP-04) :
// « La récompense est l'inscription dans le journal du server ».
import { PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  apexLineage,
  createPlayer,
  gazette,
  humanCard,
  readCrowd,
  speciesOf,
  withCrowd,
} from "./index";
import type { HumanCard, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const HOUR = 3_600_000;

/** Le début du jour `day` de la saison, plus `hours` heures. */
function on(day: number, hours = 1): number {
  return SEASON + (day - 1) * DAY_MS + hours * HOUR;
}

function player(day: number, patch: Partial<PlayerState> = {}): PlayerState {
  return { ...createPlayer(7, SEASON, on(day), { worldSeed: 27, slot: 4 }), ...patch };
}

function card(slot: number, patch: Partial<HumanCard> = {}): HumanCard {
  return {
    slot,
    name: `Humanus ${String(slot)}`,
    hue: 120,
    tier: 12,
    zone: 3,
    scores: { power: 10, cell: 10, troops: 0, loot: 0, defense: 0, duel: 0 },
    week: 0,
    contest: 0,
    seenAt: SEASON,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
    ...patch,
  };
}

describe("la vitrine d'un APEX : sa lignée, son jour et sa place sur la terre ferme", () => {
  it("un joueur sorti des eaux le montre aux autres ; en chemin, il ne montre rien de plus", () => {
    const landed = player(25, { apex: { endsAt: on(24), place: 12 } });
    expect(humanCard(landed).apex).toEqual({
      lineage: apexLineage(landed),
      at: on(24),
      place: 12,
    });
    const going = player(25, { apex: { endsAt: on(26), place: 0 } });
    expect(Object.keys(humanCard(going))).toEqual(Object.keys(humanCard(player(25))));
  });

  it("se relit telle quelle ; abîmée, la vitrine reste, sans APEX", () => {
    const apex = { lineage: "pterosaur", at: on(24), place: 3 } as const;
    const shown = card(9, { apex });
    expect(readCrowd({ cards: [JSON.parse(JSON.stringify(shown))] }).cards).toEqual([shown]);
    for (const broken of [
      { lineage: "kraken", at: on(24), place: 3 },
      { lineage: "pterosaur", at: -1, place: 3 },
      { lineage: "pterosaur", at: on(24), place: 0 },
      { lineage: "pterosaur", at: on(24), place: 1.5 },
      "pterosaur",
    ]) {
      expect(readCrowd({ cards: [{ ...card(9), apex: broken }] }).cards).toEqual([card(9)]);
    }
  });
});

describe("la Gazette inscrit chaque APEX de la saison", () => {
  it("le joueur et les autres humains sortis des eaux, le premier arrivé d'abord", () => {
    const me = player(26, { apex: { endsAt: on(25, 6), place: 30 } });
    const crowd = readCrowd([
      card(9, { apex: { lineage: "pterosaur", at: on(24), place: 3 } }),
      card(11),
      card(12, { apex: { lineage: "ankylosaur", at: on(26, 0), place: 70 } }),
    ]);
    expect(gazette(withCrowd(me, crowd)).apexes).toEqual([
      { name: "Humanus 9", lineage: "pterosaur", day: 24, place: 3, me: false },
      { name: speciesOf(me).name, lineage: apexLineage(me), day: 25, place: 30, me: true },
      { name: "Humanus 12", lineage: "ankylosaur", day: 26, place: 70, me: false },
    ]);
  });

  it("ceux arrivés aujourd'hui font la une, avant le reste des nouvelles", () => {
    const me = player(26, { apex: { endsAt: on(26, 0), place: 80 } });
    const crowd = readCrowd([
      card(9, { apex: { lineage: "pterosaur", at: on(24), place: 3 } }),
      card(12, { apex: { lineage: "ankylosaur", at: on(26, 0), place: 70 } }),
    ]);
    const paper = gazette(withCrowd(me, crowd));
    expect(paper.headline).toEqual({
      kind: "apexLanded",
      name: "Humanus 12",
      lineage: "ankylosaur",
      me: false,
    });
    expect(paper.briefs[0]).toEqual({
      kind: "apexLanded",
      name: speciesOf(me).name,
      lineage: apexLineage(me),
      me: true,
    });
    // Arrivé avant-hier : inscrit au journal de la saison, plus à la une.
    expect(
      paper.briefs.some((news) => news.kind === "apexLanded" && news.name === "Humanus 9"),
    ).toBe(false);
  });

  it("personne sur la terre ferme : un journal vide, et la une d'avant", () => {
    const paper = gazette(player(26));
    expect(paper.apexes).toEqual([]);
    expect(paper.headline?.kind).not.toBe("apexLanded");
  });

  it("en route, on n'est pas encore inscrit", () => {
    const going = player(26, { apex: { endsAt: on(27), place: 0 } });
    expect(gazette(going).apexes).toEqual([]);
  });
});
