import { APEX_ORGANELLES, simulatedEntries, tournamentEntry, tournamentMeeting } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { APEX_LINEAGES, BALANCE } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bestLineageWins, closedSeason, entryOf, heroShares } from "./equilibre";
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
  let allAt20: number | null = null;
  const visits: { at: number; useful: boolean }[] = [];
  let last = 0;
  const { frozen } = closedSeason({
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
    },
  });
  return { frozen, visitsAfter: visits };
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
    for (const { frozen } of [raider, present]) {
      const shares = heroShares(frozen);
      expect(shares.total).toBeGreaterThanOrEqual(10);
      expect(shares.total).toBeLessThanOrEqual(25);
      // Ses dégâts et ses statistiques comptent, pas seulement ses bonus ; et il reste derrière
      // l'APEX lui-même : le chien suit son maître.
      const entry = entryOf(frozen, 1);
      expect(shares.unit).toBeGreaterThanOrEqual(5);
      const apex = entry.apex.attack + entry.apex.defense;
      expect((entry.hero?.attack ?? 0) + (entry.hero?.defense ?? 0)).toBeLessThan(apex);
    }
  });

  it("le héros du joueur calme, qui a la plus petite armée, reste à 25 % de sa force au plus", () => {
    expect(heroShares(peaceful.frozen).total).toBeLessThanOrEqual(25);
  });

  it("sur ces parties, seuls un Légendaire ou un Mythique mènent à 25 % (ADR 0173, décision 5)", () => {
    const led = (state: PlayerState, hero: HeroId, stars: number): number => {
      const owned = { ...state.heroes.owned, [hero]: { level: 30, stars, experience: 0 } };
      const defense = state.heroes.defense === hero ? null : state.heroes.defense;
      return heroShares({ ...state, heroes: { ...state.heroes, owned, offense: hero, defense } })
        .total;
    };
    for (const { frozen } of [raider, present, peaceful]) {
      expect(led(frozen, "heros-helicoprion", 5)).toBeLessThan(24);
      expect(led(frozen, "heros-dunkleosteus", 5)).toBeLessThan(24);
      expect(led(frozen, "heros-mosasaure", 3)).toBeGreaterThan(24.5);
      expect(led(frozen, "heros-megalodon", 1)).toBeGreaterThan(24.5);
    }
  });

  it("à armée égale, aucune lignée ne gagne toutes ses rencontres", () => {
    // Dans ce monde-ci, à chaque `pnpm check` ; la médiane des huit mondes est vérifiée en CI
    // (`packages/bots/mondes/equilibre.test.ts`, ADR 0145), avec le même seuil.
    for (const { frozen } of [raider, present, farmer, peaceful]) {
      expect(bestLineageWins(frozen)).toBeLessThan(APEX_LINEAGES.length - 1);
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
