/**
 * Le tournoi des APEX (ADR 0111) : une rencontre entre deux APEX.
 *
 * Chaque APEX entre avec son armée figée (son entrée). Une rencontre se joue en deux combats :
 * le premier attaque et le second défend, puis les deux armées repartent de leur entrée et les
 * rôles s'inversent. Chaque combat gagné vaut 1 point ; 1 point de plus va à celui à qui il reste
 * le plus de troupes, les deux combats additionnés (décision 7). Un combat se joue comme dans le
 * jeu : il faut être plus fort que la garde d'en face, à égalité la garde tient, et chaque camp
 * perd d'autant moins qu'il était fort. Rien n'est tiré au sort (ADR 0018, règle B-25), et rien
 * n'est retiré de la partie (décision 12) : les pertes ne servent qu'à compter le dernier point.
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { ApexLineage, BannerId, TroopId } from "@o27/data";
import { troopDefense, troopStrike } from "./battle";
import { combatLossPercent, spareLosses, takeLosses } from "./hunt";
import type { CompanionForm } from "./companion";
import type { FoePaths } from "./paths";
import { raidWins } from "./rivals";

type Party = Readonly<Record<TroopId, number>>;

/** Une unité qui combat sans être une cellule : l'APEX lui-même, ou son héros. */
export interface TournamentUnit {
  readonly attack: number;
  readonly defense: number;
}

/** Un APEX tel qu'il entre dans le tournoi : tout ce que ses combats demandent, figé. */
export interface TournamentEntry {
  readonly slot: number;
  /** Le nom de son espèce, fabriqué par le jeu. */
  readonly name: string;
  readonly lineage: ApexLineage;
  /** L'alliance dont il est membre en entrant ; `null` : il joue pour lui seul. */
  readonly banner: BannerId | null;
  /** Un joueur ; faux pour un organisme simulé. */
  readonly human: boolean;
  /** L'instant où il a pris pied sur la terre ferme. */
  readonly landedAt: number;
  /** Toutes ses cellules filles, à la maison et en route. */
  readonly troops: Party;
  /** Ses branches des 27 chemins : le contre se calcule face à celles d'en face. */
  readonly paths: FoePaths;
  /** Ses bonus d'attaque, de défense et de pertes, en pourcentage. */
  readonly attackPercent: number;
  readonly defensePercent: number;
  readonly lossesPercent: number;
  /** La membrane et la Paroi. */
  readonly wall: number;
  readonly apex: TournamentUnit;
  /** Son héros (le compagnon) ; `null` sans compagnon. */
  readonly hero: TournamentUnit | null;
  /**
   * La forme de son héros à la fermeture, pour le dessiner (ADR 0116) ; elle ne compte pas dans
   * les combats. Absente sans compagnon, ou dans une entrée écrite avant qu'on la garde.
   */
  readonly heroForm?: CompanionForm;
}

/** Un combat d'une rencontre, du point de vue de celui qui attaque. */
export interface TournamentCombat {
  /** La place de l'attaquant. */
  readonly attacker: number;
  readonly force: number;
  readonly guard: number;
  readonly attackerWon: boolean;
  /** La valeur des troupes qui restent à chaque camp après ce combat. */
  readonly attackerLeft: number;
  readonly defenderLeft: number;
}

/**
 * Pourquoi le troisième point va à un camp : ses troupes restantes valent plus (`left`) ; à
 * égalité, il est sorti des eaux le premier (`landing`) ; à la même heure, sa place est la plus
 * petite (`slot`). Choix de Claude, spécification du tournoi, partie 7.
 */
export type ThirdPointReason = "left" | "landing" | "slot";

/** Une rencontre : les deux combats, les troupes restantes et les points, dans l'ordre (A, B). */
export interface TournamentMeeting {
  readonly slots: readonly [number, number];
  readonly combats: readonly [TournamentCombat, TournamentCombat];
  readonly left: readonly [number, number];
  readonly points: readonly [number, number];
  /** Le troisième point : le camp qui le prend (0 : A, 1 : B) et pourquoi. */
  readonly third: { readonly to: 0 | 1; readonly by: ThirdPointReason };
}

/** Ce que valent des troupes : chaque cellule, sa puissance plus sa défense (le classement « Troupes »). */
function troopValue(party: Party): number {
  return TROOP_IDS.reduce(
    (sum, id) => sum + party[id] * (BALANCE.troops[id].power + BALANCE.troops[id].defense),
    0,
  );
}

function pathsKey(paths: FoePaths): string {
  return `${paths.breath ?? ""}|${paths.sense ?? ""}|${paths.body ?? ""}`;
}

/**
 * Un APEX prêt à combattre : ce qui ne dépend que de lui est calculé une fois et gardé. Les
 * mémoires sont à lui seul, et leurs clés sont faites de toutes leurs entrées (règle B-30) : les
 * branches d'en face (au plus 64 jeux), un pourcentage de pertes (au plus 202 valeurs).
 */
export interface TournamentFighter {
  readonly entry: TournamentEntry;
  /** Sa force quand il attaque un adversaire qui a ces branches. */
  readonly forceAgainst: (foe: FoePaths) => number;
  /** Sa garde quand il est attaqué par un adversaire qui a ces branches. */
  readonly guardAgainst: (foe: FoePaths) => number;
  /** La valeur de ses troupes après avoir perdu ce pourcentage, en attaque ou en défense. */
  readonly leftAfter: (percent: number, attacking: boolean) => number;
}

function remembered<T>(
  compute: (key: string, value: T) => number,
): (key: string, value: T) => number {
  const memory = new Map<string, number>();
  return (key, value) => {
    const known = memory.get(key);
    if (known !== undefined) return known;
    const found = compute(key, value);
    memory.set(key, found);
    return found;
  };
}

function scaled(value: number, percent: number): number {
  return Math.floor((value * Math.max(0, 100 + percent)) / 100);
}

/** Prépare un APEX pour toutes ses rencontres. */
export function tournamentFighter(entry: TournamentEntry): TournamentFighter {
  const units = {
    attack: entry.apex.attack + (entry.hero?.attack ?? 0),
    defense: entry.apex.defense + (entry.hero?.defense ?? 0),
  };
  const force = remembered<FoePaths>((_, foe) => {
    const cells = TROOP_IDS.reduce((sum, id) => sum + entry.troops[id] * troopStrike(id, foe), 0);
    return scaled(cells + units.attack, entry.attackPercent);
  });
  const guard = remembered<FoePaths>((_, foe) => {
    const cells = TROOP_IDS.reduce((sum, id) => sum + entry.troops[id] * troopDefense(id, foe), 0);
    return scaled(cells + entry.wall + units.defense, entry.defensePercent);
  });
  // L'attaquant garde toujours une survivante, comme au pillage ; le défenseur, non.
  const left = remembered<{ percent: number; attacking: boolean }>((_, { percent, attacking }) => {
    const lost = spareLosses(takeLosses(entry.troops, percent, attacking), entry.lossesPercent);
    return troopValue(entry.troops) - troopValue(lost);
  });
  return {
    entry,
    forceAgainst: (foe) => force(pathsKey(foe), foe),
    guardAgainst: (foe) => guard(pathsKey(foe), foe),
    leftAfter: (percent, attacking) =>
      left(`${String(percent)}${attacking ? "a" : "d"}`, { percent, attacking }),
  };
}

/** Un combat : l'un attaque, l'autre défend, chacun avec son armée d'entrée. */
function combat(attacker: TournamentFighter, defender: TournamentFighter): TournamentCombat {
  const force = attacker.forceAgainst(defender.entry.paths);
  const guard = defender.guardAgainst(attacker.entry.paths);
  const rules = BALANCE.rivals.combat;
  return {
    attacker: attacker.entry.slot,
    force,
    guard,
    attackerWon: raidWins(force, guard),
    attackerLeft: attacker.leftAfter(
      combatLossPercent(rules.attackerLossPercent, force, guard),
      true,
    ),
    defenderLeft: defender.leftAfter(
      combatLossPercent(rules.defenderLossPercent, guard, force),
      false,
    ),
  };
}

/**
 * Qui prend le dernier point : les troupes restantes qui valent le plus ; à égalité, le premier
 * sorti des eaux, puis la plus petite place (choix de Claude, spécification du tournoi, partie 7).
 */
function thirdPoint(
  left: readonly [number, number],
  one: TournamentEntry,
  other: TournamentEntry,
): TournamentMeeting["third"] {
  if (left[0] !== left[1]) return { to: left[0] > left[1] ? 0 : 1, by: "left" };
  if (one.landedAt !== other.landedAt) {
    return { to: one.landedAt < other.landedAt ? 0 : 1, by: "landing" };
  }
  return { to: one.slot < other.slot ? 0 : 1, by: "slot" };
}

/** Une rencontre entre deux APEX déjà préparés. */
export function fighterMeeting(
  one: TournamentFighter,
  other: TournamentFighter,
): TournamentMeeting {
  const first = combat(one, other);
  const second = combat(other, one);
  const left: [number, number] = [
    first.attackerLeft + second.defenderLeft,
    first.defenderLeft + second.attackerLeft,
  ];
  const third = thirdPoint(left, one.entry, other.entry);
  const toOne =
    (first.attackerWon ? 1 : 0) + (second.attackerWon ? 0 : 1) + (third.to === 0 ? 1 : 0);
  return {
    slots: [one.entry.slot, other.entry.slot],
    combats: [first, second],
    left,
    points: [toOne, 3 - toOne],
    third,
  };
}

/** La rencontre de deux APEX : même entrée, même rencontre, partout. */
export function tournamentMeeting(one: TournamentEntry, other: TournamentEntry): TournamentMeeting {
  return fighterMeeting(tournamentFighter(one), tournamentFighter(other));
}
