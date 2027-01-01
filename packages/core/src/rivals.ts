/**
 * Les rivaux : les voisins du joueur dans la goutte.
 * Ce sont des organismes simulés. Rien n'est stocké : leur nom, leur tempérament, leur force
 * et leur butin se calculent à partir de la graine du monde, de leur place et du jour de saison.
 */
import { BALANCE, elementTier, ORGANELLE_IDS, PLAIN_PORTRAIT, TROOP_IDS } from "@o27/data";
import type { BannerId, Portrait, PreyKind, RivalCharacter, TroopId } from "@o27/data";
import { updateSortie } from "./sorties";
import { departing, ledBy } from "./sortie-hero";
import { allianceTechLevel, bannerOf, techBonus } from "./banners";
import { characterAt } from "./character";
import { along } from "./curve";
import { heldAt, humansBySlot } from "./crowd";
import { attackTroops, line, side, troopDefense, versusPower, withFoeAt } from "./battle";
import { offenseAtDeparture } from "./battle-hero";
import type { DefenseParts } from "./battle-hero";
import { NO_PATHS, rivalPaths } from "./paths";
import type { FoePaths } from "./paths";
import { WORLD_PLACES, hasOrganism, isGuestPlace, slotOf } from "./places";
import { anoxiaAt } from "./events";
import { raidEnergy } from "./first-raid";
import { combatLossPercent, spared, takeLosses } from "./hunt";
import {
  applyHundredths,
  armyHundredths,
  modifierPercent,
  travelMs,
  withAttackBonus,
} from "./stats";
import { cellRng, drawKind, drawTemper, organismDraw, skipRetiredName } from "./rival-draws";
import type { Battle, HumanCard, PlayerState, Raid, Step } from "./types";
import { seasonDay } from "./unlock";
import { cellDistance, organismHue, playerCell, whereKey } from "./ocean";
import type { OceanOrganism } from "./ocean";
import { seenOrganisms } from "./seen-organisms";
import { cellSlot, slotCell } from "./world";
import type { Point } from "./world";
import { specimenAt } from "./specimen";
import type { OrganismName } from "./specimen";

export { loadLoot } from "./loot";
export type { Loot } from "./loot";

const HOUR_MS = 3_600_000;

export interface Rival {
  /** Sa place dans la goutte, précédée de « r: ». La même pour tous les joueurs. */
  readonly id: string;
  readonly name: OrganismName;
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
  /** Son caractère (ADR 0073) : il règle sa force, sa réserve et son envie d'attaquer. */
  readonly character: RivalCharacter;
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
  skipRetiredName(rng);
  return {
    id: `r:${String(column)}:${String(row)}`,
    name: specimenAt(WORLD_PLACES + cellSlot(column, row)),
    hue: rng.int(360),
    kind: drawKind(rng),
    steps,
    far: steps >= 2,
    temper: drawTemper(rng),
    character: characterAt(worldSeed, column, row),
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
  const { name, kind, temper, character } = organismDraw(worldSeed, organism.slot);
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
    character,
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
  lastOcean = rivalsIn(state, (zone) => zone <= state.zone);
  lastOceanKey = key;
  return lastOcean;
}

export function higherRivals(state: PlayerState): readonly Rival[] {
  return rivalsIn(state, (zone) => zone > state.zone);
}

function rivalsIn(state: PlayerState, within: (zone: number) => boolean): readonly Rival[] {
  const home = playerCell(state);
  const humans = humansBySlot(state);
  const found: (Rival & { readonly distance: number })[] = [];
  for (const organism of seenOrganisms(state, seasonDay(state, state.now))) {
    if (organism.slot === state.slot || !within(organism.zone)) continue;
    const simulated = organismAt(state.worldSeed, organism, home);
    const human = humans.get(organism.slot);
    if (human === undefined) found.push(simulated);
    else {
      const { name, hue, banner } = human;
      found.push({ ...simulated, name, hue, banner, human: true });
    }
  }
  return found.sort((one, other) => one.distance - other.distance || (one.id < other.id ? -1 : 1));
}

/** Ce qui ne change jamais chez un organisme de l'océan : son nom, sa teinte, son tempérament. */
export function organismProfile(
  worldSeed: number,
  slot: number,
): { readonly name: OrganismName; readonly hue: number; readonly temper: number } {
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

export function nearRivals(state: PlayerState): readonly Rival[] {
  return reachableRivals(state).slice(0, BALANCE.rivals.count);
}

function occupantAt(state: PlayerState, slot: number, at: number): HumanCard | undefined {
  const human = humansBySlot(state).get(slot);
  return heldAt(human?.since ?? 0, at) ? human : undefined;
}

/**
 * La teinte d'un rival sur la carte, et s'il est humain, d'après son identifiant ; `null` s'il
 * est inconnu. Les mêmes branches que `rivalName` : un humain à sa place, l'organisme de la
 * place, ou un voisin de la goutte.
 */
export function rivalFace(
  state: PlayerState,
  id: string,
  at = Number.POSITIVE_INFINITY,
): { readonly hue: number; readonly human: boolean; readonly portrait: Portrait } | null {
  const slot = slotOf(id);
  if (slot !== null) {
    const human = occupantAt(state, slot, at);
    if (human !== undefined) return { hue: human.hue, human: true, portrait: human.portrait };
    if (hasOrganism(slot)) {
      return {
        hue: organismHue(state.worldSeed, slot),
        human: false,
        portrait: PLAIN_PORTRAIT,
      };
    }
  }
  const rival = visibleRivals(state.worldSeed, state.slot).find((found) => found.id === id);
  return rival === undefined ? null : { hue: rival.hue, human: false, portrait: PLAIN_PORTRAIT };
}

export function isPlayerId(state: PlayerState, id: string, at = Number.POSITIVE_INFINITY): boolean {
  const slot = slotOf(id);
  return slot !== null && (isGuestPlace(slot) || occupantAt(state, slot, at) !== undefined);
}

/** Le nom d'un organisme, d'après son identifiant ; vide s'il est inconnu. */
export function rivalName(
  state: PlayerState,
  id: string,
  at = Number.POSITIVE_INFINITY,
): OrganismName {
  const slot = slotOf(id);
  if (slot !== null) {
    const human = occupantAt(state, slot, at);
    if (human !== undefined) return human.name;
    if (!hasOrganism(slot)) return "";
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
  const following = (points: readonly (readonly [number, number])[], percent: number): number =>
    Math.max(1, Math.round((along(points, day) * rival.temper * percent) / 10_000));
  // Près de la surface, les organismes sont plus riches et mieux gardés.
  const guard = zone?.guardPercent ?? 100;
  const character = data.characters[rival.character];
  const rich = ((zone?.richPercent ?? 100) * character.richPercent) / 100;
  return {
    guard: following(data.guard, (guard * character.guardPercent) / 100),
    attack: following(data.attack, (guard * character.attackPercent) / 100),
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
    slotOf(rival.id) !== null &&
    anoxiaAt(state.worldSeed, rival, at)
  );
}

let helpKey = "";
let helpBase = 0;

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
      if (organism.slot === state.slot || isGuestPlace(organism.slot)) continue;
      if (bannerOf(state.worldSeed, organism.slot) !== alliance.banner) continue;
      if (cellDistance(home, organism) > rules.cells) continue;
      total += rivalStats(organismAt(state.worldSeed, organism, home), day).guard * rules.percent;
    }
    helpBase = Math.floor(total / 100);
    helpKey = key;
  }
  const boost = techBonus("reinforcements", allianceTechLevel(state, "reinforcements"));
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

function raidTripMs(state: PlayerState, rival: Rival): number {
  const { stepSeconds, firstSeconds } = BALANCE.rivals.raid;
  const ordinary =
    travelMs(departing(state), stepSeconds * rival.steps * 1000) +
    BALANCE.hunt.strikeWindowSeconds * 1000;
  const first = !rival.human && !state.firstRaidDone && state.tier <= elementTier("rivals");
  return first ? Math.min(ordinary, firstSeconds * 1000) : ordinary;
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
    energy: raidEnergy(state),
    durationMs: raidTripMs(state, rival),
    restMs: raid.restHours * HOUR_MS,
  };
}

/**
 * La force d'une attaque : celle du groupe face au tempérament de la cible, et davantage si le
 * joueur attrape la bulle pendant le combat. Aucun hasard : la plus forte des deux gagne.
 * `foe` : les branches de la cible (le contre des 27 chemins) ; aucune par défaut.
 */
export function raidForce(
  party: Readonly<Record<TroopId, number>>,
  kind: PreyKind,
  struck: boolean,
  foe: FoePaths = NO_PATHS,
): number {
  const power = versusPower(party, kind, foe);
  return struck
    ? Math.floor((power * (100 + BALANCE.rivals.raid.strikeAttackPercent)) / 100)
    : power;
}

/**
 * La force d'un groupe contre ce rival, comptée comme le moteur la compte : un organisme simulé,
 * contre ses branches du jour (le contre des 27 chemins, resolveRaid) ; un humain, avec les
 * bonus d'attaque (resolveDuel) — ses branches ne sont connues que du serveur, qui a sa partie.
 */
export function forceAgainst(
  state: PlayerState,
  rival: Rival,
  party: Readonly<Record<TroopId, number>>,
  struck: boolean,
  at = state.now,
): number {
  if (rival.human) return withAttackBonus(state, raidForce(party, rival.kind, struck));
  return raidForce(party, rival.kind, struck, rivalPaths(state, rival.id, at));
}

/** L'attaque l'emporte-t-elle ? Il faut être plus fort que la garde ; à égalité, la garde tient. */
export function raidWins(force: number, guard: number): boolean {
  return force > guard;
}

/**
 * Les morceaux de la défense du joueur : ses cellules, sa membrane et sa Paroi, ses bonus.
 * `foe` : les branches de l'attaquant (le contre des 27 chemins) ; aucune par défaut.
 */
export function defenseParts(state: PlayerState, foe: FoePaths = NO_PATHS): DefenseParts {
  let cells = 0;
  // Chaque sorte de cellule fille défend plus ou moins bien.
  for (const id of TROOP_IDS) cells += state.troops[id] * troopDefense(id, foe);
  // La membrane compte pour 1 : une défense n'est jamais nulle.
  let wall = 1;
  for (const id of ORGANELLE_IDS) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "defense") wall += effect.perLevel * state.organelles[id];
  }
  const bonus = armyHundredths(state, "defense");
  return {
    cells,
    wall,
    bonus,
    total: applyHundredths(cells + wall, bonus),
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
      // Les bonus d'attaque du joueur reviennent à affaiblir la garde qu'il affronte : ceux du
      // départ, qui ont fixé la garde (une attaque d'avant la version 33 lit ceux du moment).
      line(
        "attackBonus",
        raid.power - weakened,
        raid.attackPercent ?? modifierPercent(state, "attack"),
      ),
    ],
    null,
  );
}

/**
 * Le héros et le bonus d'attaque qui partent avec une attaque contre un organisme : la garde est
 * fixée au départ, avec le bonus d'attaque de ce moment-là, donc le rapport nomme ce héros-là et ce
 * bonus-là, pas ceux du retour.
 */
export function atDeparture(state: PlayerState): Pick<Raid, "hero" | "attackPercent"> {
  const attackPercent = modifierPercent(departing(state), "attack");
  return { ...offenseAtDeparture(state), attackPercent };
}

/** Le détail d'une attaque du joueur contre un organisme, pour le rapport. */
export function raidBattle(
  state: PlayerState,
  raid: Raid,
  struck: boolean,
  losses: Readonly<Record<TroopId, number>>,
  lossPercent: number,
): Battle {
  const foe = rivalPaths(state, raid.rival, raid.startedAt);
  const cells = versusPower(raid.party, raid.kind, foe);
  const force = raidForce(raid.party, raid.kind, struck, foe);
  const attacker = side(
    attackTroops(raid.party, raid.kind, losses, foe),
    [line("strike", force - cells, BALANCE.rivals.raid.strikeAttackPercent)],
    lossPercent,
    // Le héros parti avec l'attaque : son bonus est dans la garde fixée au départ (ADR 0146).
    raid.hero === undefined ? {} : { hero: raid.hero },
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
  const foe = rivalPaths(state, raid.rival, raid.startedAt);
  const force = raidForce(raid.party, raid.kind, struck, foe);
  const won = raidWins(force, raid.power);
  const percent = combatLossPercent(BALANCE.rivals.combat.attackerLossPercent, force, raid.power);
  const losses = spared(ledBy(state, raid), takeLosses(raid.party, percent, true));
  const battle = raidBattle(state, raid, struck, losses, percent);
  return {
    state: updateSortie(state, { ...raid, outcome: { won, struck, losses, battle } }),
    events: [{ type: "raidResolved", at, rival: raid.rival, won, struck, losses, battle }],
  };
}
