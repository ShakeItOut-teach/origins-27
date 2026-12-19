// Les cibles du tournoi des APEX (ADR 0111 ; plan BP-05), jouées sur les parties des robots figées
// à la fermeture du monde. Les chiffres sont dans `TOURNAMENT` (packages/data) ; chaque réglage
// est noté au journal d'équilibrage avec ses mesures sur onze saisons.
import {
  APEX_ORGANELLES,
  advance,
  cellPower,
  seasonEndsAt,
  simulatedEntries,
  tournamentEntry,
  tournamentMeeting,
} from "@o27/core";
import type { PlayerState, TournamentEntry } from "@o27/core";
import { APEX_LINEAGES, BALANCE, TOURNAMENT, TROOP_IDS } from "@o27/data";
import type { ApexLineage } from "@o27/data";
import { describe, expect, it } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";
import type { HumanProfile } from "./profiles";

const WORLD = { seed: 7, worldSeed: 27, slot: 4 };
const SEASON_START = 1_800_000_000_000;
const MINUTE = 60_000;

/** Une connexion du joueur et ce qu'elle a fait, après que tout est au rang 20. */
interface Visit {
  readonly at: number;
  readonly useful: boolean;
}

/** Une saison jouée, sa partie figée à la fermeture, et ses connexions après tout au rang 20. */
function season(profile: HumanProfile): { frozen: PlayerState; visitsAfter: Visit[] } {
  // Rempli par les rappels du robot : un objet, pour que le compilateur ne le croie pas toujours vide.
  const closed: { state: PlayerState | null } = { state: null };
  let allAt20: number | null = null;
  const visits: { at: number; useful: boolean }[] = [];
  let last = 0;
  simulateHuman({
    ...profile,
    ...WORLD,
    observe: {
      order(order, result, before) {
        // Tout au rang 20 : tous les organites que l’APEX demande, sans les retirés (ADR 0135).
        const done = APEX_ORGANELLES.every(
          (id) => before.organelles[id] >= BALANCE.apex.allBuildingsLevel,
        );
        if (allAt20 === null && done) allAt20 = before.now;
        // Une nouvelle connexion : plus de vingt minutes depuis le dernier ordre tenté.
        if (before.now - last > 20 * MINUTE && allAt20 !== null) {
          visits.push({ at: before.now, useful: false });
        }
        last = before.now;
        const visit = visits[visits.length - 1];
        // Toucher la cellule ne compte pas : c'est ce qu'on fait quand il n'y a rien d'autre.
        if (visit !== undefined && result.ok && order.type !== "harvest") {
          visits[visits.length - 1] = { ...visit, useful: true };
        }
      },
      dayEnd(state, day) {
        if (day === profile.days) closed.state = advance(state, seasonEndsAt(state)).state;
      },
    },
  });
  if (closed.state === null) throw new Error("saison sans fermeture");
  return { frozen: closed.state, visitsAfter: visits };
}

/** L'entrée d'une partie figée ; « s'il était APEX » pour une partie restée dans l'eau. */
function entryOf(state: PlayerState, slot: number): TournamentEntry {
  const apex = state.apex ?? { endsAt: seasonEndsAt(state), place: 0 };
  const landed = { ...state, apex: { ...apex, place: Math.max(1, apex.place) } };
  const found = tournamentEntry(landed);
  if (found === null) throw new Error("entrée attendue");
  return { ...found, slot, landedAt: slot };
}

/** Sa force et sa garde face à un adversaire sans branche, comme dans une rencontre. */
function strength(entry: TournamentEntry): number {
  const cells = (pick: "power" | "defense") =>
    TROOP_IDS.reduce((sum, id) => sum + entry.troops[id] * BALANCE.troops[id][pick], 0);
  const hero = entry.hero ?? { attack: 0, defense: 0 };
  const force = (cells("power") + entry.apex.attack + hero.attack) * (100 + entry.attackPercent);
  const guard =
    (cells("defense") + entry.wall + entry.apex.defense + hero.defense) *
    (100 + entry.defensePercent);
  return (force + guard) / 100;
}

/** La même armée dans une autre lignée : seule l'unité APEX change. */
function asLineage(state: PlayerState, entry: TournamentEntry, lineage: ApexLineage, slot: number) {
  const split = TOURNAMENT.lineages[lineage];
  const base = cellPower(state);
  return {
    ...entry,
    lineage,
    slot,
    landedAt: 0,
    apex: {
      attack: Math.floor((base * split.attackPercent) / 100),
      defense: Math.floor((base * split.defensePercent) / 100),
    },
  };
}

const raider = season({ ...HUMAN_TEN_A_DAY, raidsPerDay: 6 });
const present = season(HUMAN_TEN_A_DAY);
const farmer = season({ ...HUMAN_TEN_A_DAY, raidsPerDay: 0 });
const peaceful = season({ days: 27, sessionsPerDay: 2, sessionMinutes: 10, raidsPerDay: 0 });

describe("le tournoi des APEX joué par les robots (BP-05)", () => {
  it("le grand pilleur et le présent prennent pied sur la terre ferme : ils entrent au tournoi", () => {
    expect(tournamentEntry(raider.frozen)).not.toBeNull();
    expect(tournamentEntry(present.frozen)).not.toBeNull();
  });

  it("le combattant passe devant le fermier : le pilleur bat le présent, le récolteur et le paisible", () => {
    // Ses mots (ADR 0108) : « le fermier ne gagnera jamais le combattant grace à ses troupes plus
    // boostées par le héros ». Le récolteur et le paisible ne sortent pas des eaux : on les fait
    // entrer comme s'ils l'avaient fait.
    const fighter = entryOf(raider.frozen, 1);
    for (const other of [present, farmer, peaceful]) {
      const meeting = tournamentMeeting(fighter, entryOf(other.frozen, 2));
      expect(meeting.points[0]).toBeGreaterThanOrEqual(2);
    }
  });

  it("le héros pèse sans tout écraser : entre 10 et 25 % de la force d'un APEX actif", () => {
    // « un peu comme le chien de compagnie de l'homme, il ajoute des dégats des stats et des
    // bonus » : son unité et ses bonus, comptés en retirant le compagnon.
    for (const { frozen } of [raider, present]) {
      const withHero = strength(entryOf(frozen, 1));
      const without = strength(entryOf({ ...frozen, companion: null }, 1));
      const share = ((withHero - without) * 100) / withHero;
      expect(share).toBeGreaterThanOrEqual(10);
      expect(share).toBeLessThanOrEqual(25);
      // Ses dégâts et ses statistiques comptent, pas seulement ses bonus ; et il reste derrière
      // l'APEX lui-même : le chien suit son maître.
      const entry = entryOf(frozen, 1);
      const unit = strength({ ...entry, attackPercent: 0, defensePercent: 0 });
      const noUnit = strength({ ...entry, attackPercent: 0, defensePercent: 0, hero: null });
      const unitShare = ((unit - noUnit) * 100) / unit;
      expect(unitShare).toBeGreaterThanOrEqual(5);
      const apex = entry.apex.attack + entry.apex.defense;
      expect((entry.hero?.attack ?? 0) + (entry.hero?.defense ?? 0)).toBeLessThan(apex);
    }
  });

  it("à armée égale, aucune lignée ne gagne toutes ses rencontres", () => {
    for (const { frozen } of [raider, present, farmer, peaceful]) {
      const entry = entryOf(frozen, 0);
      const wins = APEX_LINEAGES.map(() => 0);
      APEX_LINEAGES.forEach((one, i) => {
        APEX_LINEAGES.forEach((other, j) => {
          if (j <= i) return;
          // Joué dans les deux ordres : une rencontre que seul le départage décide compte ½.
          const ahead = tournamentMeeting(
            asLineage(frozen, entry, one, 1),
            asLineage(frozen, entry, other, 2),
          );
          const behind = tournamentMeeting(
            asLineage(frozen, entry, other, 1),
            asLineage(frozen, entry, one, 2),
          );
          const first = (ahead.points[0] >= 2 ? 0.5 : 0) + (behind.points[1] >= 2 ? 0.5 : 0);
          wins[i] = (wins[i] ?? 0) + first;
          wins[j] = (wins[j] ?? 0) + 1 - first;
        });
      });
      expect(Math.max(...wins)).toBeLessThan(APEX_LINEAGES.length - 1);
    }
  });

  it("les organismes simulés sont des adversaires honnêtes : le présent en bat 60 à 90 %", () => {
    const me = {
      ...entryOf(present.frozen, WORLD.slot),
      landedAt: present.frozen.apex?.endsAt ?? 0,
    };
    const simulated = simulatedEntries(WORLD.worldSeed, SEASON_START, new Set([WORLD.slot]));
    expect(simulated.length).toBeGreaterThan(0);
    const won = simulated.filter((one) => tournamentMeeting(me, one).points[0] >= 2).length;
    expect(won * 100).toBeGreaterThanOrEqual(simulated.length * 60);
    expect(won * 100).toBeLessThanOrEqual(simulated.length * 90);
  });

  it("après tout au rang 20, chaque connexion des APEX a encore quelque chose d'utile à faire", () => {
    // La mesure du plan (BP-05, ADR 0109) : plus rien à bâtir, mais la chasse, la récolte des
    // gisements et les naissances occupent chaque connexion.
    for (const { visitsAfter } of [raider, present]) {
      expect(visitsAfter.length).toBeGreaterThan(0);
      expect(visitsAfter.filter((visit) => !visit.useful)).toEqual([]);
    }
  });
});
