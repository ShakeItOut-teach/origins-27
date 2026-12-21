/**
 * Le récit d'un combat (ADR 0144) : un rapport qui porte son combat, raconté en quatre images,
 * l'approche, le choc, la clé, le retour (ou « Après », quand on s'est défendu). Rien n'est
 * inventé : chaque image ne montre que ce que le rapport garde. La clé vient de `battleAdvice`,
 * le seul juge de l'issue ; l'écran ne refait aucun calcul de combat (règle F-01).
 */
import { battleAdvice, humansBySlot, seasonDay, seenOrganisms, visibleRivals } from "@o27/core";
import type { Battle, BattleSide, BattleTroop, PlayerState, Report } from "@o27/core";
import type { PreyKind, ReportKind, TroopId } from "@o27/data";
import { hasBattle } from "./reportText";
import { romanRank } from "./roman";
import type { BattleReport } from "./reportText";

/** De quel côté le joueur a vécu le combat. */
export type StorySide = "raid" | "hunt" | "defense" | "escort";

export type StoryStep = "approach" | "clash" | "key" | "return" | "after";

/** Le monde (PVE) ou un autre joueur (PVP) en face : le code de la carte (charte, § 3). */
export type StoryCamp = "pve" | "pvp";

/**
 * Le portrait de l'autre camp : celui du rival (`RivalVignette`), sa graine et sa teinte sur la
 * carte ; une proie, son pictogramme. Sans teinte connue, le portrait prend celle de son camp.
 */
export interface StoryFoe {
  readonly seed: string;
  readonly hue: number | null;
  readonly camp: StoryCamp;
  readonly prey: PreyKind | null;
}

export interface Story {
  readonly side: StorySide;
  /** Le joueur l'a emporté : attaque réussie, défense qui tient, allié qui tient. */
  readonly won: boolean;
  readonly steps: readonly StoryStep[];
  /** Les cellules filles du joueur, de la plus nombreuse à la moins nombreuse. */
  readonly mine: readonly BattleTroop[];
  /** Celles d'en face, quand le rapport les connaît. */
  readonly theirs: readonly BattleTroop[];
  /** La force du camp du joueur et celle d'en face. */
  readonly ours: number;
  readonly foes: number;
  readonly attack: number;
  readonly defense: number;
  /** En attaque : la sorte qui a pesé le plus, et si sans elle l'attaque échouait. */
  readonly decisive: {
    readonly troop: TroopId;
    readonly count: number;
    readonly value: number;
    readonly needed: boolean;
  } | null;
  /**
   * En défense : ce que comptaient la membrane et la Paroi, si sans elles la défense cédait, et le
   * niveau de la Paroi quand le rapport le garde (ADR 0146 ; `null` : inconnu).
   */
  readonly wall: {
    readonly value: number;
    readonly needed: boolean;
    readonly level: number | null;
  } | null;
  /** Le héros du joueur dans ce combat, et celui d'en face, quand le rapport les garde (ADR 0146). */
  readonly hero: StoryHero | null;
  readonly foeHero: StoryHero | null;
  /** Cellules filles perdues par le joueur. */
  readonly lost: number;
  readonly foe: StoryFoe;
}

/** Un héros nommé par le récit : qui, à quel niveau, et ce qu'il a ajouté, en pour cent. */
export type StoryHero = NonNullable<BattleSide["hero"]>;

const SIDES: Partial<Record<ReportKind, StorySide>> = {
  raid: "raid",
  hunt: "hunt",
  defense: "defense",
  leviathan: "defense",
  escort: "escort",
};

/** Combien de sortes de cellules filles un récit nomme et montre : les plus nombreuses. */
export const STORY_TROOPS = 3;

/** Les images de chaque récit, dans l'ordre. */
const STEPS: Readonly<Record<StorySide, readonly StoryStep[]>> = {
  raid: ["approach", "clash", "key", "return"],
  hunt: ["approach", "clash", "key", "return"],
  defense: ["approach", "clash", "key", "after"],
  escort: ["approach", "clash", "key", "after"],
};

/** Le côté du joueur dans ce combat. */
export function storySide(report: Report, battle: Battle): StorySide {
  return SIDES[report.kind] ?? (battle.mine === "attacker" ? "raid" : "defense");
}

/** Les sortes de cellules d'un camp, de la plus nombreuse à la moins nombreuse. */
export function byCount(troops: readonly BattleTroop[]): BattleTroop[] {
  return [...troops].sort((a, b) => b.count - a.count || b.each - a.each);
}

/**
 * Sans `value` de force, le joueur perdait-il ? On le demande à `battleAdvice`, le juge : le
 * même combat, le camp du joueur affaibli d'autant et compté perdant ; s'il lui manque alors de
 * la force, c'est que `value` faisait la différence.
 */
export function losesWithout(battle: Battle, value: number): boolean {
  const side = battle.mine === "attacker" ? "attacker" : "defender";
  const weaker = { ...battle[side], total: battle[side].total - value };
  const lost: Battle = { ...battle, [side]: weaker, attackerWon: battle.mine !== "attacker" };
  return battleAdvice(lost).missing > 0;
}

/** La sorte de cellule qui a pesé le plus dans l'attaque. */
function decisiveOf(battle: Battle, won: boolean): Story["decisive"] {
  if (battle.mine !== "attacker") return null;
  let best: BattleTroop | null = null;
  for (const entry of battle.attacker.troops) {
    if (best === null || entry.count * entry.each > best.count * best.each) best = entry;
  }
  if (best === null) return null;
  const value = best.count * best.each;
  return {
    troop: best.troop,
    count: best.count,
    value,
    needed: won && losesWithout(battle, value),
  };
}

/** Ce que la membrane et la Paroi ont compté dans la défense du joueur. */
function wallOf(battle: Battle, won: boolean): Story["wall"] {
  if (battle.mine !== "defender") return null;
  const lines = battle.defender.lines.filter((line) => line.key === "wall");
  const value = lines.reduce((sum, line) => sum + line.value, 0);
  const level = lines[0]?.level ?? null;
  return value > 0 ? { value, needed: won && losesWithout(battle, value), level } : null;
}

/**
 * Les héros d'un combat raconté : celui du joueur et celui d'en face, seulement s'ils ont ajouté
 * quelque chose. Des renforts ne nomment personne : le camp défendu est celui de l'allié.
 */
function heroesOf(side: StorySide, battle: Battle): Pick<Story, "hero" | "foeHero"> {
  if (side !== "raid" && side !== "defense") return { hero: null, foeHero: null };
  const named = (entry: BattleSide): StoryHero | null =>
    entry.hero !== undefined && entry.hero.percent > 0 ? entry.hero : null;
  const mine = battle.mine === "attacker" ? battle.attacker : battle.defender;
  const theirs = battle.mine === "attacker" ? battle.defender : battle.attacker;
  return { hero: named(mine), foeHero: named(theirs) };
}

/** Le portrait de l'autre camp : sa teinte sur la carte, et s'il s'agit d'un autre joueur. */
export function storyFoe(state: PlayerState, report: Report, battle: Battle): StoryFoe {
  const seed = report.who === "" ? report.kind : report.who;
  const ocean = /^o:(\d{1,4})$/.exec(report.who);
  if (ocean !== null) {
    const slot = Number(ocean[1]);
    const human = humansBySlot(state).get(slot);
    if (human !== undefined) return { seed, hue: human.hue, camp: "pvp", prey: null };
    const organism = seenOrganisms(state, seasonDay(state, state.now)).find(
      (found) => found.slot === slot,
    );
    if (organism !== undefined) return { seed, hue: organism.hue, camp: "pve", prey: null };
  }
  const rival = visibleRivals(state.worldSeed, state.slot).find((found) => found.id === report.who);
  if (rival !== undefined) return { seed, hue: rival.hue, camp: "pve", prey: null };
  // Une proie, une bête : pas de teinte sur la carte, seulement leur sorte.
  return { seed, hue: null, camp: "pve", prey: battle.kind };
}

/**
 * L'assaillant d'un allié défendu : le rapport ne garde que l'allié (`who`), jamais celui qui
 * attaquait. Un portrait neutre, plutôt que celui de l'allié.
 */
function escortFoe(report: Report): StoryFoe {
  return { seed: report.kind, hue: null, camp: "pve", prey: null };
}

/**
 * Le rapport du joueur lui-même pour ce combat, s'il le garde : seul lui sait le butin et les
 * pertes. Un combat lu dans le fil de l'alliance n'en a pas ; il ne se raconte pas, il se lit
 * en entier (ADR 0144), pour ne jamais dire « sans butin » d'un combat dont on ignore le butin.
 */
export function ownReport(state: PlayerState, report: Report): BattleReport | null {
  const own = state.reports.find(
    (kept) => kept.at === report.at && kept.kind === report.kind && kept.who === report.who,
  );
  return own !== undefined && hasBattle(own) ? own : null;
}

/** Le récit d'un rapport qui porte son combat. */
export function storyOf(state: PlayerState, report: Report, battle: Battle): Story {
  const side = storySide(report, battle);
  const advice = battleAdvice(battle);
  // Des renforts : c'est l'allié qui tient ou qui cède, comme le dit le rapport. Le camp défendu
  // est le sien : ses cellules, sa Paroi et ses pertes ne sont pas celles du joueur, et le rapport
  // ne garde que les pertes du joueur (report.troops), pas les sortes qu'il a envoyées.
  const escort = side === "escort";
  const won = escort ? report.won : advice.won;
  const mine = battle.mine === "attacker" ? battle.attacker : battle.defender;
  const theirs = battle.mine === "attacker" ? battle.defender : battle.attacker;
  return {
    side,
    won,
    steps: STEPS[side],
    mine: escort ? [] : byCount(mine.troops),
    theirs: byCount(theirs.troops),
    ours: mine.total,
    foes: theirs.total,
    attack: battle.attacker.total,
    defense: battle.defender.total,
    decisive: decisiveOf(battle, won),
    wall: escort ? null : wallOf(battle, won),
    ...heroesOf(side, battle),
    lost: escort ? report.troops : mine.troops.reduce((sum, entry) => sum + entry.lost, 0),
    foe: escort ? escortFoe(report) : storyFoe(state, report, battle),
  };
}

/** « Pl. I » à « Pl. IV » : le numéro de l'image, en chiffres romains, comme une planche. */
export function plateNumber(index: number): string {
  return romanRank(index);
}

/** L'image suivante ou précédente, sans sortir du récit. */
export function stepAt(index: number, count: number): number {
  return Math.max(0, Math.min(count - 1, index));
}

export type StoryArrow = "previous" | "next";

/**
 * La flèche qui garde le focus quand l'image change : la même, sauf au bord du récit, où elle
 * disparaît et où l'autre la remplace. Le focus ne sort jamais de la fenêtre (règle F-12).
 */
export function arrowToKeep(held: StoryArrow, index: number, count: number): StoryArrow {
  if (held === "next" && index >= count - 1) return "previous";
  if (held === "previous" && index <= 0) return "next";
  return held;
}
