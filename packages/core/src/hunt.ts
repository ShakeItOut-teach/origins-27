/**
 * La chasse : force d'un groupe, pertes, issue du combat.
 * Entiers uniquement. Aucun hasard (ADR 0018, règle B-25) : la plus forte des deux forces
 * l'emporte, comme dans un pillage.
 */
import { BALANCE, ORGANELLE_IDS, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { PreyKind, ResourceId, TroopId } from "@o27/data";
import { modifierPercent } from "./stats";
import { ledBy } from "./sortie-hero";
import { fallen, groupsOut, updateSortie } from "./sorties";
import { MICRO } from "./types";
import type { GameEvent, Hunt, PlayerState, Step } from "./types";

export type Party = Readonly<Record<TroopId, number>>;

/** Un groupe vide, ou complété à partir de quelques sortes seulement. */
export function partyOf(some: Partial<Record<TroopId, number>> = {}): Record<TroopId, number> {
  return {
    hunter: 0,
    armored: 0,
    swift: 0,
    toxic: 0,
    guardian: 0,
    scout: 0,
    carrier: 0,
    rotifer: 0,
    tardigrade: 0,
    copepod: 0,
    salp: 0,
    chaetognath: 0,
    ostracod: 0,
    krill: 0,
    larvacean: 0,
    eurypterid: 0,
    trilobite: 0,
    conodont: 0,
    nautiloid: 0,
    diatom: 0,
    beggiatoa: 0,
    metopus: 0,
    nauplius: 0,
    erythropsidinium: 0,
    foraminifer: 0,
    coccolithophore: 0,
    volvox: 0,
    ctenophore: 0,
    ...some,
  };
}

export function partySize(party: Party): number {
  return TROOP_IDS.reduce((sum, id) => sum + party[id], 0);
}

export function missingTroops(state: PlayerState, party: Party): boolean {
  return partySize(party) === 0 || TROOP_IDS.some((id) => party[id] > state.troops[id]);
}

export function troopsLeft(state: PlayerState, party: Party): Record<TroopId, number> {
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] -= party[id];
  return troops;
}

/** Force d'un groupe face à une sorte de proie : la cellule du bon type compte davantage. */
export function partyPower(party: Party, kind: PreyKind): number {
  return TROOP_IDS.reduce(
    (sum, id) =>
      sum +
      party[id] *
        BALANCE.troops[id].power *
        (STRONG_AGAINST[id] === kind ? BALANCE.hunt.strongMultiplier : 1),
    0,
  );
}

/**
 * La part du combat que pèse le groupe, de 1 à 99 %. À force égale : la moitié. Elle ne décide
 * pas de l'issue : elle dit combien de cellules on y laisse, et aide les robots à choisir.
 */
export function winChance(party: Party, kind: PreyKind, preyPower: number): number {
  const power = partyPower(party, kind);
  if (power <= 0) return 1;
  const percent = Math.round((100 * power) / (power + preyPower));
  return Math.max(1, Math.min(99, percent));
}

/**
 * La force d'une chasse : celle du groupe face à la proie, et bien davantage si le joueur touche
 * la proie pendant le combat.
 */
export function huntForce(party: Party, kind: PreyKind, struck: boolean): number {
  const power = partyPower(party, kind);
  return struck ? Math.floor((power * (100 + BALANCE.hunt.strikeAttackPercent)) / 100) : power;
}

/** La chasse est-elle gagnée ? Il faut être plus fort que la proie ; à égalité, elle s'échappe. */
export function huntWins(force: number, prey: number): boolean {
  return force > prey;
}

/**
 * Cellules perdues. Victoire : d'autant moins que le groupe était fort. Défaite : au moins
 * la moitié, mais jamais toutes : il reste toujours une survivante pour rentrer.
 */
export function lossesFor(party: Party, chance: number, won: boolean): Record<TroopId, number> {
  const percent = won
    ? Math.floor((100 - chance) / 2)
    : Math.min(90, 50 + Math.floor((100 - chance) / 4));
  return takeLosses(party, percent, true);
}

/** Les mêmes pertes, réduites à ce pourcentage (arrondi en dessous). */
function scaleLosses(
  losses: Readonly<Record<TroopId, number>>,
  percent: number,
): Record<TroopId, number> {
  const kept = { ...losses };
  for (const id of TROOP_IDS) kept[id] = Math.floor((losses[id] * percent) / 100);
  return kept;
}

/**
 * La part qu'un camp perd dans un combat contre un organisme : `base` % à force égale, moins
 * quand il est plus fort que l'autre, davantage quand il est plus faible. Bornée.
 */
export function combatLossPercent(base: number, own: number, foe: number): number {
  const rules = BALANCE.rivals.combat;
  if (own <= 0) return rules.maxLossPercent;
  const percent = Math.round((base * Math.max(0, foe)) / own);
  return Math.max(rules.minLossPercent, Math.min(rules.maxLossPercent, percent));
}

/**
 * Retire `percent` % d'un groupe, réparti sur les sortes les plus nombreuses. Avec `keepOne`,
 * il reste toujours une survivante (pour rentrer à la maison).
 *
 * Comme si l'on retirait une cellule à la fois dans la sorte la plus nombreuse (à égalité, la
 * première dans l'ordre des sortes) : les sortes au-dessus d'un niveau y descendent, puis les
 * premières à ce niveau perdent une cellule de plus. Le coût ne dépend pas du nombre de pertes
 * (règle B-22).
 */
export function takeLosses(
  party: Party,
  percent: number,
  keepOne: boolean,
): Record<TroopId, number> {
  const toLose = plannedLosses(partySize(party), percent, keepOne);
  const lost = partyOf();
  if (toLose === 0) return lost;
  const above = (level: number): number =>
    TROOP_IDS.reduce((sum, id) => sum + Math.max(0, party[id] - level), 0);
  // Le plus bas niveau où descendre toutes les sortes ne coûte pas plus que les pertes.
  let low = 0;
  let high = TROOP_IDS.reduce((top, id) => Math.max(top, party[id]), 0);
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (above(middle) <= toLose) high = middle;
    else low = middle + 1;
  }
  let extra = toLose - above(low);
  for (const id of TROOP_IDS) {
    lost[id] = Math.max(0, party[id] - low);
    if (extra > 0 && party[id] >= low && low > 0) {
      lost[id] += 1;
      extra -= 1;
    }
  }
  return lost;
}

/**
 * Combien de cellules un combat prend à un groupe de `size` cellules, avant les pouvoirs qui en
 * épargnent : `percent` de lui, arrondi en dessous, en gardant une survivante si `keepOne`.
 */
export function plannedLosses(size: number, percent: number, keepOne: boolean): number {
  const most = keepOne ? Math.max(0, size - 1) : size;
  return Math.max(0, Math.min(most, Math.floor((size * percent) / 100)));
}

/** Accélération des naissances, en pourcentage ; `null` tant que rien ne fait naître de cellules. */
function trainingBonus(state: PlayerState): number | null {
  let bonus: number | null = null;
  for (const id of ORGANELLE_IDS) {
    const effect = BALANCE.organelles[id].effect;
    const level = state.organelles[id];
    if (effect.kind === "trainingSpeed" && level > 0) {
      bonus = (bonus ?? 0) + effect.percentPerLevel * (level - 1);
    }
  }
  return bonus;
}

/** Le joueur peut-il faire naître des cellules filles ? Leur nombre n'a pas de plafond. */
export function canTrain(state: PlayerState): boolean {
  return trainingBonus(state) !== null;
}

/** Le prix de `count` cellules filles de cette sorte, payé d'avance (en millionièmes). */
export function trainingCost(troop: TroopId, count: number): Readonly<Record<ResourceId, number>> {
  const data = BALANCE.troops[troop];
  return {
    sugar: data.cost.sugar * MICRO * count,
    bricks: data.cost.bricks * MICRO * count,
    proteins: data.proteins * MICRO * count,
  };
}

/**
 * Combien de cellules d'une sorte le bouton « Max » fait naître : autant que le permettent
 * 90 % de chaque ressource. Aucun autre plafond : c'est l'entretien qui limite une armée.
 */
export function maxTrainable(state: PlayerState, troop: TroopId): number {
  const data = BALANCE.troops[troop];
  const percent = BALANCE.training.maxSpendPercent;
  const prices: readonly (readonly [number, number])[] = [
    [state.resources.sugar, data.cost.sugar],
    [state.resources.bricks, data.cost.bricks],
    [state.resources.proteins, data.proteins],
  ];
  let count = Number.POSITIVE_INFINITY;
  for (const [stock, price] of prices) {
    if (price <= 0) continue;
    count = Math.min(count, Math.floor((stock * percent) / (100 * price * MICRO)));
  }
  return Number.isFinite(count) ? Math.max(0, count) : 0;
}

/** Durée d'une naissance, en millisecondes : plus courte quand l'organite monte de niveau. */
export function trainMs(state: PlayerState, troop: TroopId): number {
  const bonus = trainingBonus(state) ?? 0;
  const base = Math.floor((BALANCE.troops[troop].seconds * 100_000) / (100 + bonus));
  return Math.max(1000, Math.floor((base * (100 + modifierPercent(state, "trainTime"))) / 100));
}

/** Parts d'entretien des cellules filles vivantes, à la maison comme en sortie. */
function upkeepParts(state: PlayerState): number {
  let parts = 0;
  for (const id of TROOP_IDS) {
    let alive = state.troops[id];
    for (const sortie of groupsOut(state)) alive += sortie.party[id] - fallen(sortie, id);
    // Une cellule de rang 2 mange davantage.
    parts += alive * BALANCE.troops[id].upkeep;
  }
  return parts;
}

/**
 * Ce que les cellules filles vivantes consomment, à la maison comme en sortie, en
 * millionièmes de sucre par milliseconde. C'est l'entretien qui limite la taille d'une armée.
 */
export function upkeepRate(state: PlayerState): number {
  const raw = upkeepParts(state) * BALANCE.troopUpkeep.milliPerSecond;
  return Math.max(0, Math.floor((raw * (100 + modifierPercent(state, "upkeep"))) / 100));
}

/**
 * Ce que mange une seule cellule fille de cette sorte, en millionièmes de sucre par heure :
 * sa part de l'entretien, réductions comprises (la même règle que `upkeepRate`).
 */
export function troopUpkeepPerHour(state: PlayerState, troop: TroopId): number {
  const raw = BALANCE.troops[troop].upkeep * BALANCE.troopUpkeep.milliPerSecond * 3_600_000;
  return Math.max(0, Math.floor((raw * (100 + modifierPercent(state, "upkeep"))) / 100));
}

/**
 * Somme, pour i de 0 à count - 1, de floor((start + i × step) / divisor) : entiers positifs,
 * calcul direct en quelques tours, quel que soit `count`.
 */
function floorSum(count: number, divisor: number, step: number, start: number): number {
  let [n, m, a, b] = [count, divisor, step, start];
  let total = 0;
  for (;;) {
    if (a >= m) {
      total += ((n * (n - 1)) / 2) * Math.floor(a / m);
      a %= m;
    }
    if (b >= m) {
      total += n * Math.floor(b / m);
      b %= m;
    }
    const top = a * n + b;
    if (top < m) return total;
    [n, b, m, a] = [Math.floor(top / m), top % m, a, m];
  }
}

/** L'entretien total de `count` états qui se suivent, le premier avec `born` naissances. */
export type UpkeepSeries = (born: number, count: number) => number;

/**
 * L'entretien des états qui suivent des naissances de la sorte `troop` : `series(born, count)`
 * est la somme des `upkeepRate` de `count` états, le premier comptant `born` cellules filles
 * de plus qu'aujourd'hui, chacun des suivants une de plus. Calculée d'un coup.
 */
export function upkeepSeries(state: PlayerState, troop: TroopId): UpkeepSeries {
  const percent = 100 + modifierPercent(state, "upkeep");
  const scale = BALANCE.troopUpkeep.milliPerSecond * percent;
  const step = BALANCE.troops[troop].upkeep * scale;
  const start = upkeepParts(state) * scale;
  return (born, count) =>
    percent <= 0 || count <= 0 ? 0 : floorSum(count, 100, step, start + born * step);
}
/** Toutes les cellules filles du joueur : à la maison, en chasse, et celles qui vont naître. */
export function troopsOwned(state: PlayerState): number {
  let total = partySize(state.troops) + (state.training?.remaining ?? 0);
  for (const lot of state.trainingQueue) total += lot.count;
  for (const sortie of groupsOut(state)) {
    total += partySize(sortie.party);
    if (sortie.outcome !== null) total -= partySize(sortie.outcome.losses);
  }
  return total;
}

/** Les pertes une fois comptés les pouvoirs qui épargnent des cellules (recherche militaire). */
export function spared(
  state: PlayerState,
  losses: Readonly<Record<TroopId, number>>,
): Record<TroopId, number> {
  return spareLosses(losses, modifierPercent(state, "losses"));
}

/**
 * Les pertes une fois retiré ce qu'un pouvoir épargne : `modifier` est le pourcentage de la
 * statistique « pertes » (négatif : des cellules épargnées), arrondi en dessous sorte par sorte.
 */
export function spareLosses(
  losses: Readonly<Record<TroopId, number>>,
  modifier: number,
): Record<TroopId, number> {
  const percent = Math.max(0, 100 + modifier);
  const kept = { ...losses };
  if (percent === 100) return kept;
  for (const id of TROOP_IDS) kept[id] = Math.floor((losses[id] * percent) / 100);
  return kept;
}

/**
 * Le combat a lieu : soit le joueur vient de toucher la proie, soit la fenêtre est passée sans
 * toucher. Rien n'est tiré : la force du groupe contre celle de la proie décide.
 */
export function resolveHunt(state: PlayerState, hunt: Hunt, at: number, struck: boolean): Step {
  const base = winChance(hunt.party, hunt.kind, hunt.power);
  const won = huntWins(huntForce(hunt.party, hunt.kind, struck), hunt.power);
  const full = lossesFor(hunt.party, base, won);
  // Les proies se chassent pour leurs protéines : on y perd dix fois moins de cellules qu'à la
  // guerre. Les prédateurs (identifiants « p: ») gardent leurs pertes entières.
  const prey = !hunt.prey.startsWith("p:");
  const scaled = prey ? scaleLosses(full, BALANCE.hunt.preyLossPercent) : full;
  const losses = spared(ledBy(state, hunt), scaled);
  const event: GameEvent = { type: "huntResolved", at, prey: hunt.prey, won, struck, losses };
  return {
    state: updateSortie(state, { ...hunt, outcome: { won, struck, losses } }),
    events: [event],
  };
}
