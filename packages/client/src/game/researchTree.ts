/**
 * La recherche dessinée en arbre : un tronc, une branche par famille, un médaillon par
 * recherche. Ce module met l'état du joueur en forme pour le dessin (noms, niveaux, mots,
 * libellés lus au lecteur d'écran) et choisit le médaillon montré en détail. Le composant
 * `ResearchTree` ne fait que dessiner ce qu'il reçoit.
 */
import {
  drillBonus,
  drillMaxLevel,
  drillOffer,
  heroTravelHundredths,
  modifierPercent,
  researchOffer,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  BALANCE,
  DRILL_IDS,
  EVOLUTION_BRANCHES,
  EVOLUTION_IDS,
  HEROES,
  STAT_NAME_KEYS,
} from "@o27/data";
import type { DrillId, EvolutionBranch, EvolutionId, StatId, TextKey } from "@o27/data";
import type { Layer } from "./engrave";
import { BRANCH_GLYPHS, BRANCH_TONES } from "./glyphsBranches";
import type { BranchTone } from "./glyphsBranches";
import { EVOLUTION_GLYPHS } from "./glyphsEvolutions";
import { missingText } from "./organelle-needs";
import { fillText, levelOutOf, translate } from "./text";
import type { Lang } from "./text";

/** Le pictogramme dans le médaillon d’un pouvoir militaire : il dit son rôle (charte, § 7). */
export type TreeGlyph = "attack" | "shield" | "speed" | "heart";

/** La forme d'un médaillon. Deux états se distinguent par la forme, jamais par la teinte seule. */
export type TreeLook = "open" | "blocked" | "running" | "maxed";

export interface TreeNode<Id extends string = string> {
  readonly id: Id;
  readonly name: string;
  readonly level: number;
  readonly max: number;
  readonly look: TreeLook;
  /** Le pictogramme au trait d’un pouvoir militaire, ou rien. */
  readonly glyph: TreeGlyph | null;
  /** L’icône gravée d’une évolution, son dessin à elle (choix 3A, ADR 0120), ou rien. */
  readonly icon: TreeIcon | null;
  /** L'étiquette de papier accrochée sous le médaillon (« 2/10 », « Porté »), ou rien. */
  readonly tag: string | null;
  /** Le mot sous l'étiquette (« S’exprime »), ou rien. */
  readonly caption: string | null;
  /** Ce que dit le lecteur d'écran : le nom, le niveau, l'état. */
  readonly label: string;
  readonly testId: string;
}

/**
 * Une icône gravée de l’arbre des évolutions (ADR 0120), celle d’une branche ou d’une
 * évolution : son nom et ses formes, pour `Glyph`, et la teinte de rôle de sa branche.
 */
export interface TreeIcon {
  readonly name: string;
  readonly layers: readonly Layer[];
  readonly tone: BranchTone;
}

export interface TreeBranch<Id extends string = string> {
  readonly id: string;
  readonly name: string;
  readonly testId: string;
  /** Un compte à côté du nom de la branche (« 2/3 » gènes), ou rien. */
  readonly count: string | null;
  readonly countLabel: string | null;
  /** L’icône de la branche, près de son nom, ou rien. */
  readonly glyph?: TreeIcon;
  readonly nodes: readonly TreeNode<Id>[];
}

export interface Tree<Id extends string = string> {
  readonly trunk: string;
  readonly branches: readonly TreeBranch<Id>[];
}

/** Un pourcentage signé, dans la langue du joueur : « +4 % », « −5 % ». */
export function signedPercent(lang: Lang, value: number): string {
  const key: TextKey = value >= 0 ? "tree.percent.up" : "tree.percent.down";
  return fillText(translate(lang, key), { n: Math.abs(value) });
}

/** Le libellé d'un médaillon à niveaux : nom, niveau, et l'état s'il y en a un. */
function levelLabel(lang: Lang, name: string, level: number, max: number, state: string | null) {
  const holes = { name, n: level, m: max };
  return state === null
    ? fillText(translate(lang, "tree.node"), holes)
    : fillText(translate(lang, "tree.node.state"), { ...holes, state });
}

/** L’icône gravée d’une branche d’évolution, et sa teinte. */
function branchIcon(branch: EvolutionBranch): TreeIcon {
  return { name: `branch-${branch}`, layers: BRANCH_GLYPHS[branch], tone: BRANCH_TONES[branch] };
}

function evolutionLook(state: PlayerState, id: EvolutionId): TreeLook {
  if (state.research?.evolution === id) return "running";
  const blocked = researchOffer(state, id).blocked;
  if (blocked === "maxLevel") return "maxed";
  return blocked === null ? "open" : "blocked";
}

/** Ce que l'on dit d'une évolution, en plus de son niveau : son état, ou ce qui l'empêche. */
function evolutionState(state: PlayerState, lang: Lang, id: EvolutionId): string | null {
  const look = evolutionLook(state, id);
  if (look === "blocked") return evolutionBlockReason(state, lang, id);
  if (look === "running") return translate(lang, "tree.state.running");
  if (look === "maxed") return translate(lang, "tree.state.maxed");
  return null;
}

function captionOf(lang: Lang, look: TreeLook): string | null {
  return look === "running" ? translate(lang, "tree.caption.running") : null;
}

function evolutionNode(state: PlayerState, lang: Lang, id: EvolutionId): TreeNode<EvolutionId> {
  const max = BALANCE.research.maxLevel;
  const level = state.evolutions[id];
  const look = evolutionLook(state, id);
  const name = translate(lang, `evolution.${id}.name`);
  return {
    id,
    name,
    level,
    max,
    look,
    glyph: null,
    icon: {
      name: `evolution-${id}`,
      layers: EVOLUTION_GLYPHS[id],
      tone: BRANCH_TONES[BALANCE.evolutions[id].branch],
    },
    tag: levelOutOf(lang, level, max),
    caption: captionOf(lang, look),
    label: levelLabel(lang, name, level, max, evolutionState(state, lang, id)),
    testId: `evolution-${id}`,
  };
}

/** Les évolutions de la cellule : le Plasmide en tronc, une branche par famille. */
export function evolutionTree(state: PlayerState, lang: Lang): Tree<EvolutionId> {
  return {
    trunk: translate(lang, "organelle.plasmid.name"),
    branches: EVOLUTION_BRANCHES.map((branch) => ({
      id: branch,
      name: translate(lang, `branch.${branch}`),
      testId: `branch-${branch}`,
      count: null,
      countLabel: null,
      glyph: branchIcon(branch),
      nodes: EVOLUTION_IDS.filter((id) => BALANCE.evolutions[id].branch === branch).map((id) =>
        evolutionNode(state, lang, id),
      ),
    })),
  };
}

const DRILL_GLYPHS: Readonly<Record<DrillId, TreeGlyph>> = {
  fury: "attack",
  guard: "shield",
  survival: "heart",
  haste: "speed",
};

function drillNode(state: PlayerState, lang: Lang, id: DrillId): TreeNode<DrillId> {
  const max = drillMaxLevel();
  const level = state.drills[id];
  const maxed = drillOffer(state, id).blocked === "maxLevel";
  const name = translate(lang, `drill.${id}.name`);
  const look: TreeLook = maxed ? "maxed" : "open";
  return {
    id,
    name,
    level,
    max,
    look,
    glyph: DRILL_GLYPHS[id],
    icon: null,
    tag: levelOutOf(lang, level, max),
    caption: null,
    label: levelLabel(lang, name, level, max, maxed ? translate(lang, "tree.state.maxed") : null),
    testId: `drill-${id}`,
  };
}

/** La recherche militaire : le Réticulum en tronc, une seule branche. */
export function drillTree(state: PlayerState, lang: Lang): Tree<DrillId> {
  const trunk = translate(lang, "organelle.reticulum.name");
  const nodes = DRILL_IDS.map((id) => drillNode(state, lang, id));
  const branch = { id: "drills", name: translate(lang, "rub.troops"), nodes };
  return {
    trunk,
    branches: [{ ...branch, testId: "drills-branch", count: null, countLabel: null }],
  };
}

/**
 * Le médaillon montré en détail. Celui que le joueur a touché, s'il est encore dans l'arbre ;
 * sinon celui qui s'exprime, sinon le premier que l'on peut lancer, sinon le premier porté,
 * sinon le tout premier. Un arbre vide : rien.
 */
export function chosenNode<Id extends string>(
  tree: Tree<Id>,
  touched: string | null,
): TreeNode<Id> | null {
  const nodes = tree.branches.flatMap((branch) => branch.nodes);
  const pick = (test: (node: TreeNode<Id>) => boolean): TreeNode<Id> | undefined =>
    nodes.find(test);
  return (
    pick((node) => node.id === touched) ??
    pick((node) => node.look === "running") ??
    pick((node) => node.look === "open") ??
    nodes[0] ??
    null
  );
}

/** Le nombre de médaillons de la plus longue branche : la hauteur de l'arbre. */
export function treeHeight(tree: Tree): number {
  return Math.max(0, ...tree.branches.map((branch) => branch.nodes.length));
}

/**
 * Ce que donne une recherche, dit au joueur : « Attaque : +4 % → +6 % ». Au niveau 0, ce que
 * donnera le premier niveau ; au plus haut niveau, ce qu'elle donne. Les pourcentages viennent
 * du moteur.
 */
/**
 * Ce qui se montre d'un effet : le chiffre d'après ne suit la flèche que s'il y en a un et qu'il
 * y a déjà un effet ; sans effet encore, on montre directement ce que donnera le premier niveau.
 */
export function shownSteps(
  now: number,
  next: number | null,
): { readonly now: number; readonly next: number | null } {
  return next !== null && now !== 0 ? { now, next } : { now: next ?? now, next: null };
}

export function effectLine(
  lang: Lang,
  stat: StatId,
  steps: { now: number; next: number | null },
): string {
  const name = translate(lang, STAT_NAME_KEYS[stat]);
  const { now, next } = shownSteps(steps.now, steps.next);
  if (next === null) {
    return fillText(translate(lang, "tree.effect.now"), {
      stat: name,
      v: signedPercent(lang, now),
    });
  }
  return fillText(translate(lang, "tree.effect.next"), {
    stat: name,
    now: signedPercent(lang, now),
    next: signedPercent(lang, next),
  });
}

/** Ce qu'une évolution change, toutes sources comptées : maintenant, et au niveau suivant. */
export interface EvolutionSteps {
  readonly now: number;
  /** Rien au plus haut niveau, ni quand le niveau suivant n'apporte plus rien. */
  readonly next: number | null;
  /** Le plancher des durées et des coûts est atteint : le niveau suivant n'apporte rien. */
  readonly floor: boolean;
}

/**
 * Courant porteur renforce le héros de mouvement : son gain réel se lit sur les trajets. Le
 * niveau suivant n'apporte plus rien quand la part des héros sur les trajets, celle que lit la
 * durée d'un trajet (`heroTravelHundredths`, sans arrondi), est déjà à son plancher (T1-64).
 */
function heroAtFloor(state: PlayerState): boolean {
  return heroTravelHundredths(state) <= HEROES.movementFloorPercent * 100;
}

export function statSteps(
  before: PlayerState,
  after: PlayerState,
  stat: StatId,
): { readonly now: number; readonly next: number; readonly still: boolean } {
  const now = modifierPercent(before, stat);
  const next = modifierPercent(after, stat);
  return { now, next, still: next === now && now <= BALANCE.modifierFloorPercent };
}

/**
 * Le gain réel d'un niveau (T1-63) : la statistique, toutes sources comptées par le moteur
 * (`modifierPercent`), avant et après ce niveau. Les réductions se multiplient et s'arrêtent au
 * plancher (les trajets d'un joueur qui a un héros de mouvement le passent) : là, le niveau
 * suivant n'apporte rien, et la fiche le dit.
 */
export function evolutionSteps(state: PlayerState, id: EvolutionId): EvolutionSteps {
  const stat = BALANCE.evolutions[id].stat;
  if (researchOffer(state, id).blocked === "maxLevel") {
    return { now: modifierPercent(state, stat), next: null, floor: false };
  }
  const after = { ...state, evolutions: { ...state.evolutions, [id]: state.evolutions[id] + 1 } };
  const { now, next, still } = statSteps(state, after, stat);
  const floor = stat === "heroSpeed" ? heroAtFloor(state) : still;
  return { now, next: floor ? null : next, floor };
}

/**
 * L'effet d'une évolution : la statistique qu'elle touche, toutes sources comptées, et ce
 * qu'elle sera au niveau suivant (T1-63).
 */
export function evolutionEffect(state: PlayerState, lang: Lang, id: EvolutionId): string {
  return effectLine(lang, BALANCE.evolutions[id].stat, evolutionSteps(state, id));
}

export function drillSteps(state: PlayerState, id: DrillId): EvolutionSteps {
  const level = state.drills[id];
  const now = drillBonus(id, level);
  if (drillOffer(state, id).blocked === "maxLevel") return { now, next: null, floor: false };
  const after = { ...state, drills: { ...state.drills, [id]: level + 1 } };
  const floor = statSteps(state, after, BALANCE.drills.powers[id].stat).still;
  return { now, next: floor && level > 0 ? null : drillBonus(id, level + 1), floor };
}

export function drillEffect(state: PlayerState, lang: Lang, id: DrillId): string {
  return effectLine(lang, BALANCE.drills.powers[id].stat, drillSteps(state, id));
}

/** Ce qui empêche d'exprimer une évolution, dit au joueur ; rien si on peut la lancer. */
export function evolutionBlockReason(state: PlayerState, lang: Lang, id: EvolutionId) {
  const offer = researchOffer(state, id);
  if (offer.blocked === "maxLevel") return translate(lang, "tree.state.maxed");
  // Le Plasmide n'est pas au niveau voulu : le refus commun le nomme (ADR 0104).
  if (offer.blocked === "needsOrganelle") return missingText(lang, offer.missing);
  return null;
}
