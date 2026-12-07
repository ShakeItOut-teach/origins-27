/**
 * Les rivaux : les voisins du joueur dans la goutte.
 * Ce sont des organismes simulés. Rien n'est stocké : leur nom, leur tempérament, leur force
 * et leur butin se calculent à partir de la graine du monde, de leur place et du jour de saison.
 */
import { BALANCE, ORGANELLE_IDS, TROOP_IDS } from "@o27/data";
import type { BannerId, PreyKind, TroopId } from "@o27/data";
import { allianceTechLevel, bannerOf } from "./banners";
import { humansBySlot } from "./crowd";
import { attackTroops, line, side, withFoeAt } from "./battle";
import { anoxiaAt } from "./events";
import { combatLossPercent, partyOf, partyPower, partySize, spared, takeLosses } from "./hunt";
import { modifierPercent, travelMs } from "./stats";
import { cellRng, drawKind, drawName, drawTemper, organismDraw } from "./rival-draws";
import { createRng } from "./rng";
import { MICRO } from "./types";
import type { Battle, PlayerState, Raid, Step } from "./types";
import { seasonDay } from "./unlock";
import { cellDistance, organismHue, playerCell, seenOrganisms, whereKey } from "./ocean";
import type { OceanOrganism } from "./ocean";
import { slotCell } from "./world";
import type { Point } from "./world";

const HOUR_MS = 3_600_000;

export interface Rival {
  /** Sa place dans la goutte, précédée de « r: ». La même pour tous les joueurs. */
  readonly id: string;
  readonly name: string;
  /** Teinte de sa créature, de 0 à 359. */
  readonly hue: number;
  /** Son tempérament : il fixe quel type de cellule fille compte double contre lui. */
  readonly kind: PreyKind;
  /** Sa distance, en pas : 1 pour un voisin direct, 2 pour un voisin en diagonale. */
  readonly steps: number;
  /** Voisin en diagonale ou plus lointain. */
  readonly far: boolean;
  /** Sa valeur par rapport à un rival moyen, en pourcentage. */
  readonly temper: number;
  /** Sa zone dans l'océan (0 = les abysses) : plus haut, il est plus riche et mieux gardé. */
  readonly zone: number;
  /** Sa case. */
  readonly x: number;
  readonly y: number;
  /** Sa bannière ; `null` pour un voisin de la goutte, avant l'océan. */
  readonly banner: BannerId | null;
  /**
   * Un vrai joueur tient cette place. On l'espionne et on l'attaque sous garde-fous (monde
   * partagé, étape 3) : le combat se joue chez le serveur, qui lit les deux parties.
   */
  readonly human: boolean;
}

export interface RivalStats {
  readonly guard: number;
  readonly attack: number;
  /** Ce qu'il y a à prendre, en unités entières. */
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
}

function rivalAt(worldSeed: number, column: number, row: number, steps: number): Rival {
  const rng = cellRng(worldSeed, column, row);
  return {
    id: `r:${String(column)}:${String(row)}`,
    name: drawName(rng),
    hue: rng.int(360),
    kind: drawKind(rng),
    steps,
    far: steps >= 2,
    temper: drawTemper(rng),
    zone: 0,
    x: column,
    y: row,
    banner: null,
    human: false,
  };
}

const NEIGHBOURS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

/** Les voisins d'un joueur : d'abord les quatre directs, puis ceux en diagonale. */
export function visibleRivals(worldSeed: number, slot: number): readonly Rival[] {
  const home = slotCell(slot);
  return NEIGHBOURS.slice(0, BALANCE.rivals.count).map(([dx, dy]) =>
    rivalAt(worldSeed, home.x + dx, home.y + dy, Math.abs(dx) + Math.abs(dy)),
  );
}

/** Un organisme de l'océan : son nom et son tempérament ne dépendent que de sa place. */
function organismAt(
  worldSeed: number,
  organism: OceanOrganism,
  home: Point,
): Rival & { readonly distance: number } {
  const { name, kind, temper } = organismDraw(worldSeed, organism.slot);
  const distance = cellDistance(home, organism);
  const steps = Math.max(1, Math.ceil(distance / BALANCE.ocean.cellsPerStep));
  return {
    id: `o:${String(organism.slot)}`,
    name,
    hue: organism.hue,
    kind,
    steps,
    far: steps >= 2,
    temper,
    zone: organism.zone,
    x: organism.x,
    y: organism.y,
    banner: bannerOf(worldSeed, organism.slot),
    distance,
    human: false,
  };
}

let lastOceanKey = "";
let lastOcean: readonly Rival[] = [];

/**
 * L'océan : tous les organismes que le joueur peut atteindre, du plus proche au plus lointain.
 * Ce sont ceux de sa zone et des zones plus profondes ; plus haut, il faut d'abord remonter.
 */
export function oceanRivals(state: PlayerState): readonly Rival[] {
  const day = seasonDay(state, state.now);
  const key = [state.worldSeed, state.slot, whereKey(state), day].join("/");
  if (key === lastOceanKey) return lastOcean;
  const home = playerCell(state);
  const humans = humansBySlot(state);
  const found: (Rival & { readonly distance: number })[] = [];
  for (const organism of seenOrganisms(state, day)) {
    if (organism.slot === state.slot || organism.zone > state.zone) continue;
    // Un organisme simulé cède sa case au joueur qui s'y installe.
    if (organism.x === home.x && organism.y === home.y) continue;
    const simulated = organismAt(state.worldSeed, organism, home);
    const human = humans.get(organism.slot);
    found.push(
      human === undefined
        ? simulated
        : // Un humain porte sa vraie bannière : c'est elle qui dit s'il est un allié.
          { ...simulated, name: human.name, hue: human.hue, banner: human.banner, human: true },
    );
  }
  found.sort((one, other) => one.distance - other.distance || (one.id < other.id ? -1 : 1));
  lastOceanKey = key;
  lastOcean = found;
  return found;
}

/** Ce qui ne change jamais chez un organisme de l'océan : son nom, sa teinte, son tempérament. */
export function organismProfile(
  worldSeed: number,
  slot: number,
): { readonly name: string; readonly hue: number; readonly temper: number } {
  const { name, hue, temper } = organismAt(
    worldSeed,
    { slot, x: 0, y: 0, zone: 0, hue: organismHue(worldSeed, slot) },
    { x: 0, y: 0 },
  );
  return { name, hue, temper };
}

/** Les organismes que le joueur peut espionner et attaquer, selon son palier. */
export function reachableRivals(state: PlayerState): readonly Rival[] {
  return state.tier >= BALANCE.ocean.tier
    ? oceanRivals(state)
    : visibleRivals(state.worldSeed, state.slot);
}

/** Les plus proches voisins : ceux de la liste « Les rivaux », et ceux qui viennent attaquer. */
export function nearRivals(state: PlayerState): readonly Rival[] {
  return reachableRivals(state).slice(0, BALANCE.rivals.count);
}

/** Le nom d'un organisme, d'après son identifiant ; vide s'il est inconnu. */
export function rivalName(state: PlayerState, id: string): string {
  const ocean = /^o:(\d{1,4})$/.exec(id);
  if (ocean !== null) {
    const slot = Number(ocean[1]);
    const human = humansBySlot(state).get(slot);
    if (human !== undefined) return human.name;
    return organismAt(
      state.worldSeed,
      { slot, x: 0, y: 0, zone: 0, hue: organismHue(state.worldSeed, slot) },
      { x: 0, y: 0 },
    ).name;
  }
  return visibleRivals(state.worldSeed, state.slot).find((rival) => rival.id === id)?.name ?? "";
}

/** Force et butin d'un rival un jour donné : il grandit avec la saison. */
export function rivalStats(rival: Rival, day: number): RivalStats {
  const data = BALANCE.rivals;
  const zone = BALANCE.ocean.zones[rival.zone];
  const grown = (line: { base: number; perDay: number }, percent: number): number =>
    Math.max(
      1,
      Math.round(((line.base + line.perDay * (day - 1)) * rival.temper * percent) / 10_000),
    );
  // Près de la surface, les organismes sont plus riches et mieux gardés.
  const guard = zone?.guardPercent ?? 100;
  const rich = zone?.richPercent ?? 100;
  return {
    guard: grown(data.guard, guard),
    attack: grown(data.attack, guard),
    sugar: grown(data.sugar, rich),
    bricks: grown(data.bricks, rich),
    proteins: grown(data.proteins, rich),
  };
}

/** Un membre de l'alliance du joueur : on ne l'attaque pas, et il n'attaque pas. */
export function isAlly(state: PlayerState, rival: Rival): boolean {
  return state.alliance !== null && rival.banner === state.alliance.banner;
}

/** Un organisme pris dans une zone anoxique : sa garde faiblit tant qu'elle dure. */
export function rivalWeakened(state: PlayerState, rival: Rival, at: number): boolean {
  return (
    state.tier >= BALANCE.events.tier &&
    rival.id.startsWith("o:") &&
    anoxiaAt(state.worldSeed, rival, at)
  );
}

let helpKey = "";
let helpBase = 0;

/**
 * Les renforts : chaque allié assez proche envoie une part de sa garde défendre la cellule du
 * joueur. La technologie « Renforts » de l'alliance les grossit.
 */
export function reinforcements(state: PlayerState, at: number): number {
  const alliance = state.alliance;
  if (alliance === null) return 0;
  const day = seasonDay(state, at);
  const key = [state.worldSeed, state.slot, whereKey(state), day, alliance.banner].join("/");
  if (key !== helpKey) {
    const rules = BALANCE.alliance.reinforcements;
    const home = playerCell(state);
    let total = 0;
    for (const organism of seenOrganisms(state, day)) {
      if (organism.slot === state.slot) continue;
      if (bannerOf(state.worldSeed, organism.slot) !== alliance.banner) continue;
      if (cellDistance(home, organism) > rules.cells) continue;
      total += rivalStats(organismAt(state.worldSeed, organism, home), day).guard * rules.percent;
    }
    helpBase = Math.floor(total / 100);
    helpKey = key;
  }
  const boost =
    BALANCE.alliance.techs.reinforcements.percentPerLevel *
    allianceTechLevel(state, "reinforcements");
  return Math.floor((helpBase * (100 + boost)) / 100);
}

export interface RaidOffer extends RivalStats {
  /** Sa garde est affaiblie par une zone anoxique. */
  readonly weakened: boolean;
  readonly energy: number;
  /** Aller, combat et retour. */
  readonly durationMs: number;
  readonly restMs: number;
}

/** Ce qu'une attaque contre ce rival demande et peut rapporter, à cet instant. */
export function raidOffer(state: PlayerState, rival: Rival, at: number): RaidOffer {
  const raid = BALANCE.rivals.raid;
  const full = rivalStats(rival, seasonDay(state, at));
  const weakened = rivalWeakened(state, rival, at);
  const guard = weakened
    ? Math.max(1, Math.floor((full.guard * (100 + BALANCE.events.anoxia.guardPercent)) / 100))
    : full.guard;
  const stats = { ...full, guard };
  return {
    ...stats,
    weakened,
    // On ne peut jamais prendre qu'une part des protéines d'un organisme.
    proteins: Math.floor((stats.proteins * raid.proteinSharePercent) / 100),
    energy: raid.energy,
    durationMs:
      travelMs(state, raid.stepSeconds * rival.steps * 1000) +
      BALANCE.hunt.strikeWindowSeconds * 1000,
    restMs: raid.restHours * HOUR_MS,
  };
}

/**
 * La force d'une attaque : celle du groupe face au tempérament de la cible, et davantage si le
 * joueur attrape la bulle pendant le combat. Aucun hasard : la plus forte des deux gagne.
 */
export function raidForce(
  party: Readonly<Record<TroopId, number>>,
  kind: PreyKind,
  struck: boolean,
): number {
  const power = partyPower(party, kind);
  return struck
    ? Math.floor((power * (100 + BALANCE.rivals.raid.strikeAttackPercent)) / 100)
    : power;
}

/** L'attaque l'emporte-t-elle ? Il faut être plus fort que la garde ; à égalité, la garde tient. */
export function raidWins(force: number, guard: number): boolean {
  return force > guard;
}

/** Les morceaux de la défense du joueur : ses cellules, sa membrane et sa Paroi, ses bonus. */
export function defenseParts(state: PlayerState): {
  readonly cells: number;
  readonly wall: number;
  readonly bonusPercent: number;
  readonly total: number;
} {
  let cells = 0;
  // Chaque sorte de cellule fille défend plus ou moins bien.
  for (const id of TROOP_IDS) cells += state.troops[id] * BALANCE.troops[id].defense;
  // La membrane compte pour 1 : une défense n'est jamais nulle.
  let wall = 1;
  for (const id of ORGANELLE_IDS) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "defense") wall += effect.perLevel * state.organelles[id];
  }
  const bonusPercent = modifierPercent(state, "defense");
  return {
    cells,
    wall,
    bonusPercent,
    total: Math.floor(((cells + wall) * (100 + bonusPercent)) / 100),
  };
}

/** Défense du joueur : ses cellules à la maison, plus sa Paroi. Jamais nulle. */
export function defensePower(state: PlayerState): number {
  return defenseParts(state).total;
}

/** La garde que l'attaque a affrontée, morceau par morceau : garde, anoxie, bonus d'attaque. */
function guardSide(state: PlayerState, raid: Raid): Battle["defender"] {
  const rival = oceanRivals(state).find((entry) => entry.id === raid.rival);
  if (rival === undefined) return side([], [line("guard", raid.power)], null);
  const full = rivalStats(rival, seasonDay(state, raid.startedAt)).guard;
  const anoxia = BALANCE.events.anoxia.guardPercent;
  const weakened = rivalWeakened(state, rival, raid.startedAt)
    ? Math.max(1, Math.floor((full * (100 + anoxia)) / 100))
    : full;
  return side(
    [],
    [
      line("guard", full),
      line("weakened", weakened - full, anoxia),
      // Les bonus d'attaque du joueur reviennent à affaiblir la garde qu'il affronte.
      line("attackBonus", raid.power - weakened, modifierPercent(state, "attack")),
    ],
    null,
  );
}

/** Le détail d'une attaque du joueur contre un organisme, pour le rapport. */
export function raidBattle(
  state: PlayerState,
  raid: Raid,
  struck: boolean,
  losses: Readonly<Record<TroopId, number>>,
  lossPercent: number,
): Battle {
  const cells = partyPower(raid.party, raid.kind);
  const force = raidForce(raid.party, raid.kind, struck);
  const attacker = side(
    attackTroops(raid.party, raid.kind, losses),
    [line("strike", force - cells, BALANCE.rivals.raid.strikeAttackPercent)],
    lossPercent,
  );
  const defender = guardSide(state, raid);
  // Où était la cible à l'instant du combat (ADR 0063).
  return withFoeAt(state, raid.rival, {
    mine: "attacker",
    attacker,
    defender,
    attackerWon: raidWins(attacker.total, defender.total),
    kind: raid.kind,
  });
}

/**
 * Le combat de l'attaque en cours a lieu : le joueur vient de toucher, ou la fenêtre est passée.
 * Pas de hasard : la force décide. L'attaquant perd d'autant moins qu'il était fort.
 */
export function resolveRaid(state: PlayerState, raid: Raid, at: number, struck: boolean): Step {
  const force = raidForce(raid.party, raid.kind, struck);
  const won = raidWins(force, raid.power);
  const percent = combatLossPercent(BALANCE.rivals.combat.attackerLossPercent, force, raid.power);
  const losses = spared(state, takeLosses(raid.party, percent, true));
  const battle = raidBattle(state, raid, struck, losses, percent);
  return {
    state: { ...state, raid: { ...raid, outcome: { won, struck, losses, battle } } },
    events: [{ type: "raidResolved", at, won, struck, losses, battle }],
  };
}

export interface Loot {
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
}

/**
 * Ce qu'un groupe emporte : tout ce qu'il peut porter. Une brique pèse deux sucres. Le sucre
 * et les briques se partagent la charge ; les protéines ne se chargent qu'en dernier, s'il
 * reste de la place.
 */
export function loadLoot(carry: number, available: Loot): Loot {
  const raid = BALANCE.rivals.raid;
  const weight = available.sugar + 2 * available.bricks;
  const share = (amount: number): number =>
    weight <= carry ? amount : Math.floor((amount * carry) / weight);
  const sugar = share(available.sugar);
  const bricks = share(available.bricks);
  const left = Math.max(0, carry - sugar - 2 * bricks);
  return {
    sugar,
    bricks,
    proteins: Math.min(available.proteins, Math.floor(left / raid.proteinWeight)),
  };
}

/** Le groupe d'attaque est rentré : survivantes à la maison, butin dans la réserve. */
export function raidBack(
  state: PlayerState,
  raid: Raid,
  room: Readonly<Record<"sugar" | "bricks" | "proteins", number>>,
): Step {
  const won = raid.outcome?.won === true;
  const losses = raid.outcome?.losses ?? partyOf();
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] += raid.party[id] - losses[id];

  // Chaque survivante porte une charge limitée ; une brique pèse deux sucres.
  let load = 0;
  for (const id of TROOP_IDS) load += (raid.party[id] - losses[id]) * BALANCE.troops[id].carry;
  const carry = Math.floor(
    (load * BALANCE.rivals.raid.carryPerCell * MICRO * (100 + modifierPercent(state, "carry"))) /
      100,
  );
  const taken = won
    ? loadLoot(carry, { sugar: raid.sugar, bricks: raid.bricks, proteins: raid.proteins })
    : { sugar: 0, bricks: 0, proteins: 0 };
  const gained = {
    sugar: Math.min(Math.max(0, room.sugar), taken.sugar),
    bricks: Math.min(Math.max(0, room.bricks), taken.bricks),
    proteins: Math.min(Math.max(0, room.proteins), taken.proteins),
  };
  const lost =
    taken.sugar -
    gained.sugar +
    (taken.bricks - gained.bricks) +
    (taken.proteins - gained.proteins);

  return {
    state: {
      ...state,
      raid: null,
      troops,
      resources: {
        sugar: state.resources.sugar + gained.sugar,
        bricks: state.resources.bricks + gained.bricks,
        proteins: state.resources.proteins + gained.proteins,
      },
      // Un combat mené jusqu'au bout compte, gagné ou perdu.
      counters: raid.cancelled
        ? state.counters
        : {
            ...state.counters,
            rivalFights: state.counters.rivalFights + 1,
            lootTaken:
              state.counters.lootTaken +
              Math.floor((gained.sugar + gained.bricks + gained.proteins) / MICRO),
          },
      placeReadyAt: won
        ? { ...state.placeReadyAt, [raid.rival]: raid.returnsAt + raid.restMs }
        : state.placeReadyAt,
    },
    events: [
      {
        type: "raidReturned",
        at: raid.returnsAt,
        rival: raid.rival,
        won,
        gained,
        lost,
        losses: partySize(losses),
        cancelled: raid.cancelled,
        ...(raid.outcome?.battle === undefined ? {} : { battle: raid.outcome.battle }),
      },
    ],
  };
}
