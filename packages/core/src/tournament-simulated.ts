/**
 * Les organismes simulés au tournoi des APEX (ADR 0111, décision 9) : ceux qui ont pris pied sur
 * la terre ferme avant la fermeture jouent tant que le monde a moins de 50 joueurs humains. Ils
 * n'ont pas de partie : leur entrée vient des courbes de `data`, depuis la graine du monde
 * (règle B-26). Le hasard semé dit qui ils sont (leur lignée), jamais qui gagne (règle B-25).
 * Choix de Claude (spécification du tournoi, partie 9).
 */
import { APEX_LINEAGES, BALANCE, SEASON_DAYS, TOURNAMENT } from "@o27/data";
import { simulatedLandingAt } from "./apex";
import { bannerOf } from "./banners";
import { partyOf } from "./hunt";
import { organismHue, ZONE_COUNT } from "./ocean";
import { NO_PATHS } from "./paths";
import { organismDraw } from "./rival-draws";
import { rivalStats } from "./rivals";
import type { Rival } from "./rivals";
import { createRng } from "./rng";
import { specimenAt } from "./specimen";
import type { TournamentEntry } from "./tournament";
import { seasonEndOf } from "./unlock";

const RULES = TOURNAMENT.simulated;
/** Le sel de la suite qui tire la lignée d'un organisme simulé. */
const LINEAGE_SALT = 0x2f6b_a1c3;

/** L'organisme simulé d'une place, sur la terre ferme : la dernière zone de l'océan. */
function landedRival(worldSeed: number, slot: number): Rival {
  const draw = organismDraw(worldSeed, slot);
  return {
    id: `o:${String(slot)}`,
    name: draw.name,
    hue: organismHue(worldSeed, slot),
    kind: draw.kind,
    steps: 1,
    far: false,
    temper: draw.temper,
    character: draw.character,
    zone: ZONE_COUNT - 1,
    x: 0,
    y: 0,
    banner: bannerOf(worldSeed, slot),
    human: false,
  };
}

/** L'entrée d'un organisme simulé : sa garde et son attaque du dernier jour, en armée et en unité. */
function simulatedEntry(worldSeed: number, slot: number, landedAt: number): TournamentEntry {
  const rival = landedRival(worldSeed, slot);
  const stats = rivalStats(rival, SEASON_DAYS);
  const troop = RULES.troop;
  const cells = Math.floor(
    (stats.guard * RULES.armyPercent) / (100 * BALANCE.troops[troop].defense),
  );
  const rng = createRng((worldSeed ^ LINEAGE_SALT ^ Math.imul(slot + 1, 0x9e37_79b1)) >>> 0);
  return {
    slot,
    name: `Specimen ${String(specimenAt(slot).specimen)}`,
    lineage: APEX_LINEAGES[rng.int(APEX_LINEAGES.length)] ?? "pterosaur",
    banner: rival.banner,
    human: false,
    landedAt,
    troops: partyOf({ [troop]: cells }),
    paths: NO_PATHS,
    attackPercent: 0,
    defensePercent: 0,
    lossesPercent: 0,
    wall: 0,
    apex: {
      attack: Math.floor((stats.attack * RULES.unitPercent) / 100),
      defense: Math.floor((stats.guard * RULES.unitPercent) / 100),
    },
    hero: null,
  };
}

/**
 * Les organismes simulés qui ont pris pied sur la terre ferme avant la fermeture, par place
 * croissante, sauf sur les places tenues par des humains.
 */
export function simulatedEntries(
  worldSeed: number,
  seasonStart: number,
  humanSlots: ReadonlySet<number>,
): TournamentEntry[] {
  const end = seasonEndOf(seasonStart);
  const found: TournamentEntry[] = [];
  for (let slot = 0; slot < BALANCE.world.organisms; slot++) {
    if (humanSlots.has(slot)) continue;
    const landedAt = simulatedLandingAt(worldSeed, seasonStart, slot);
    if (landedAt < end) found.push(simulatedEntry(worldSeed, slot, landedAt));
  }
  return found;
}

/** Les organismes simulés jouent-ils ? Seulement sous le seuil d'humains du monde. */
export function simulatedPlay(humans: number): boolean {
  return humans < RULES.belowHumans;
}
