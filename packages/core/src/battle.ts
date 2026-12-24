/**
 * Le détail d'un combat, pour la page du rapport : les cellules de chaque camp, ce que vaut
 * chacune, ce qui s'ajoute à leur force, les pertes, et ce qui a fait la différence.
 * Ce module ne décide rien : il raconte les nombres que le combat a vraiment utilisés.
 */
import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { PreyKind, ReportKind, TroopId } from "@o27/data";
import { playerCell, seenOrganisms } from "./ocean";
import { counterPercent, NO_PATHS } from "./paths";
import type { FoePaths } from "./paths";
import type { Battle, BattleLine, BattleSide, BattleTroop, PlayerState } from "./types";
import { seasonDay } from "./unlock";

type Party = Readonly<Record<TroopId, number>>;

/** Ce que vaut une cellule à l'attaque contre ce tempérament : double si elle est du bon type. */
export function attackEach(troop: TroopId, kind: PreyKind): number {
  return (
    BALANCE.troops[troop].power *
    (STRONG_AGAINST[troop] === kind ? BALANCE.hunt.strongMultiplier : 1)
  );
}

/** Une valeur entière, au contre de branche (×2 ou ×½, arrondi au-dessus : jamais 0). */
function countered(value: number, percent: number): number {
  return Math.ceil((value * percent) / 100);
}

/**
 * Ce que vaut une cellule à l'attaque contre un adversaire : le contre de branche quand elle est
 * d'une branche et que l'adversaire en a une à sa fourche ; sinon la sorte de proie. Jamais les
 * deux (spécification des 27 chemins). Une proie n'a pas de branche : `foe` reste `NO_PATHS`.
 */
export function troopAttack(troop: TroopId, kind: PreyKind, foe: FoePaths = NO_PATHS): number {
  const counter = counterPercent(troop, foe);
  return counter === null
    ? attackEach(troop, kind)
    : countered(BALANCE.troops[troop].power, counter);
}

/**
 * Ce que vaut une cellule à l'attaque contre un adversaire qui n'est pas une proie (le tournoi des
 * APEX, ADR 0111) : le contre de branche quand il y en a un, sinon sa puissance, sans bonus de
 * sorte de proie.
 */
export function troopStrike(troop: TroopId, foe: FoePaths): number {
  const counter = counterPercent(troop, foe);
  const power = BALANCE.troops[troop].power;
  return counter === null ? power : countered(power, counter);
}

/** Ce que vaut une cellule en défense contre un adversaire : le contre de branche, s'il y en a un. */
export function troopDefense(troop: TroopId, foe: FoePaths = NO_PATHS): number {
  const counter = counterPercent(troop, foe);
  const defense = BALANCE.troops[troop].defense;
  return counter === null ? defense : countered(defense, counter);
}

/** La cellule a-t-elle l'avantage : la bonne sorte de proie, ou la branche qui bat celle d'en face. */
function favoured(troop: TroopId, kind: PreyKind | null, foe: FoePaths): boolean {
  const counter = counterPercent(troop, foe);
  return counter === null ? kind !== null && STRONG_AGAINST[troop] === kind : counter > 100;
}

/** Ce que valent des cellules en défense contre un adversaire (des renforts, par exemple). */
export function partyDefense(party: Party, foe: FoePaths = NO_PATHS): number {
  return TROOP_IDS.reduce((sum, id) => sum + party[id] * troopDefense(id, foe), 0);
}

/**
 * Force d'un groupe face à un adversaire qui a peut-être des branches. Sans branche en face,
 * c'est exactement `partyPower` (la chasse n'a jamais de contre de branche).
 */
export function versusPower(party: Party, kind: PreyKind, foe: FoePaths = NO_PATHS): number {
  return TROOP_IDS.reduce((sum, id) => sum + party[id] * troopAttack(id, kind, foe), 0);
}

/** Les cellules d'un groupe à l'attaque, une ligne par sorte présente. */
export function attackTroops(
  party: Party,
  kind: PreyKind,
  losses: Party,
  foe: FoePaths = NO_PATHS,
): BattleTroop[] {
  return TROOP_IDS.filter((id) => party[id] > 0).map((id) => ({
    troop: id,
    count: party[id],
    each: troopAttack(id, kind, foe),
    strong: favoured(id, kind, foe),
    lost: losses[id],
  }));
}

/** Les cellules restées à la maison, en défense, une ligne par sorte présente. */
export function defenseTroops(
  troops: Party,
  losses: Party,
  foe: FoePaths = NO_PATHS,
): BattleTroop[] {
  return TROOP_IDS.filter((id) => troops[id] > 0).map((id) => ({
    troop: id,
    count: troops[id],
    each: troopDefense(id, foe),
    strong: favoured(id, null, foe),
    lost: losses[id],
  }));
}

export function troopsTotal(troops: readonly BattleTroop[]): number {
  return troops.reduce((sum, entry) => sum + entry.count * entry.each, 0);
}

export function line(key: BattleLine["key"], value: number, percent = 0): BattleLine {
  return { key, value, percent };
}

export function bonusLine(
  key: "attackBonus" | "defenseBonus",
  value: number,
  hundredths: number,
): BattleLine {
  const percent = Math.floor(hundredths / 100);
  const whole = percent * 100 === hundredths;
  return { ...line(key, value, percent), ...(whole ? {} : { hundredths }) };
}

/**
 * Un camp : ses cellules, ses lignes, et une force qui en est exactement la somme. `hero` : son
 * héros, s'il en avait un (ADR 0146) ; il ne compte pas dans la somme, son bonus y est déjà.
 */
export function side(
  troops: readonly BattleTroop[],
  lines: readonly BattleLine[],
  lossPercent: number | null,
  hero: Pick<BattleSide, "hero"> = {},
): BattleSide {
  const kept = lines.filter((entry) => entry.value !== 0 || isRoundedBonus(entry));
  const total = troopsTotal(troops) + kept.reduce((sum, entry) => sum + entry.value, 0);
  return { troops, lines: kept, total, lossPercent, ...hero };
}

function isRoundedBonus({ key, percent }: BattleLine): boolean {
  return (key === "attackBonus" || key === "defenseBonus") && percent !== 0;
}

/** Ce qu'il fallait de plus, et avec quoi, pour que le combat tourne autrement. */
export interface BattleAdvice {
  /** Le joueur a-t-il gagné ce combat (attaque réussie ou défense qui tient) ? */
  readonly won: boolean;
  /** L'écart entre les deux forces, et ce qu'il représente par rapport à la plus faible. */
  readonly margin: number;
  readonly marginPercent: number;
  /** Ce qu'il aurait fallu en plus au joueur pour l'emporter ; 0 s'il a gagné. */
  readonly missing: number;
  /** La meilleure de ses cellules pour combler ce manque, et combien il en fallait. */
  readonly troop: TroopId | null;
  readonly troopCount: number;
  /** En attaque : toucher la bulle pendant le combat aurait suffi. */
  readonly strikeWouldWin: boolean;
  readonly strikePercent: number;
}

/**
 * Sans `value` de force, le camp du joueur perdait-il ? La même règle que le combat : l'attaquant
 * doit dépasser la garde, le défenseur n'a qu'à égaler l'attaque.
 */
export function losesWithout(battle: Battle, value: number): boolean {
  const attacking = battle.mine === "attacker";
  const left = (attacking ? battle.attacker : battle.defender).total - value;
  const foe = (attacking ? battle.defender : battle.attacker).total;
  return attacking ? left <= foe : left < foe;
}

/**
 * La clé du combat. En attaque, il faut être plus fort que la garde ; en défense, une défense
 * au moins égale à l'attaque la repousse. Aucun hasard : l'écart dit tout.
 */
export function battleAdvice(battle: Battle, kind: ReportKind): BattleAdvice {
  const attacking = battle.mine === "attacker";
  const [mine, foe] = attacking
    ? [battle.attacker, battle.defender]
    : [battle.defender, battle.attacker];
  const won = attacking === battle.attackerWon;
  const margin = Math.abs(mine.total - foe.total);
  const weaker = Math.max(1, Math.min(mine.total, foe.total));
  const target = attacking ? foe.total + 1 : foe.total;
  const missing = won ? 0 : Math.max(0, target - mine.total);
  const best = missing > 0 ? bestTroop(mine) : null;
  const strikePercent =
    kind === "hunt" ? BALANCE.hunt.strikeAttackPercent : BALANCE.rivals.raid.strikeAttackPercent;
  const struck = mine.lines.some((entry) => entry.key === "strike");
  return {
    won,
    margin,
    marginPercent: Math.round((100 * margin) / weaker),
    missing,
    troop: best?.troop ?? null,
    troopCount: best === null ? 0 : cellsToWin(battle, target, best.each),
    strikeWouldWin: !won && attacking && !struck && forceIfStruck(mine, strikePercent) >= target,
    strikePercent,
  };
}

function bestTroop(mine: BattleSide): BattleTroop | null {
  let best: BattleTroop | null = null;
  for (const entry of mine.troops) if (best === null || entry.each > best.each) best = entry;
  return best;
}

export function hundredthsOf(side: BattleSide, key: BattleLine["key"]): number {
  const found = side.lines.find((entry) => entry.key === key);
  return found?.hundredths ?? (found?.percent ?? 0) * 100;
}

function valueOf(mine: BattleSide, key: BattleLine["key"]): number {
  return mine.lines.reduce((sum, entry) => sum + (entry.key === key ? entry.value : 0), 0);
}

function forceIfStruck(mine: BattleSide, strikePercent: number): number {
  const struck = Math.floor((troopsTotal(mine.troops) * (100 + strikePercent)) / 100);
  return Math.floor((struck * (10_000 + hundredthsOf(mine, "attackBonus"))) / 10_000);
}

function beforeBonus(value: number, hundredths: number): number {
  return Math.ceil((value * 10_000) / (10_000 + hundredths));
}

function cellsToWin(battle: Battle, target: number, each: number): number {
  const mine = battle[battle.mine];
  const needed =
    battle.mine === "attacker"
      ? beforeBonus(
          beforeBonus(target, hundredthsOf(mine, "attackBonus")),
          hundredthsOf(mine, "strike"),
        )
      : beforeBonus(target - valueOf(mine, "reinforcements"), hundredthsOf(mine, "defenseBonus")) -
        valueOf(mine, "wall");
  return Math.ceil((needed - troopsTotal(mine.troops)) / Math.max(1, each));
}

/**
 * Le combat avec la case de l'organisme visé ou venu attaquer, figée à cet instant (ADR 0063) :
 * celle d'un organisme de l'océan (identifiant « o: »). Un voisin de la goutte, avant l'océan,
 * n'a pas de case sur la carte : le combat reste sans case.
 */
export function withFoeAt(state: PlayerState, id: string, battle: Battle): Battle {
  const match = /^o:(\d{1,4})$/.exec(id);
  if (match === null) return battle;
  const slot = Number(match[1]);
  const day = seasonDay(state, state.now);
  const organism = seenOrganisms(state, day).find((entry) => entry.slot === slot);
  return organism === undefined ? battle : { ...battle, foeAt: { x: organism.x, y: organism.y } };
}

/** Le combat sans la case de l'autre camp : pour ceux qui n'étaient ni l'un ni l'autre. */
export function withoutFoeAt(battle: Battle): Battle {
  const { mine, attacker, defender, attackerWon, kind } = battle;
  return { mine, attacker, defender, attackerWon, kind };
}

/**
 * Un combat entre deux humains, vu de chaque côté (ADR 0063) : l'attaquant garde la case de sa
 * cible, le défenseur celle de l'attaquant, à l'instant du combat ; les renforts, aucune.
 */
export function duelViews(
  fought: Battle,
  attacker: PlayerState,
  defender: PlayerState,
): { readonly battle: Battle; readonly asDefender: Battle; readonly asHelper: Battle } {
  const plain = withoutFoeAt(fought);
  return {
    battle: { ...plain, mine: "attacker", foeAt: playerCell(defender) },
    asDefender: { ...plain, mine: "defender", foeAt: playerCell(attacker) },
    asHelper: { ...plain, mine: "defender" },
  };
}
