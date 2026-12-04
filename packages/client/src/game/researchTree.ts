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
  evolutionBonus,
  familyGenes,
  researchOffer,
  seasonDraw,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  BALANCE,
  DRILL_IDS,
  EVOLUTION_BRANCHES,
  EVOLUTION_IDS,
  GENE_FAMILIES,
  MUTATION_IDS,
  STAT_NAME_KEYS,
} from "@o27/data";
import type { DrillId, EvolutionBranch, EvolutionId, MutationId, StatId, TextKey } from "@o27/data";
import { translate } from "./text";
import type { Lang } from "./text";

/** Le pictogramme dans le médaillon : il dit le rôle de la branche (charte, § 7). */
export type TreeGlyph = "attack" | "shield" | "harvest" | "speed" | "heart" | "gene";

/** La forme d'un médaillon. Deux états se distinguent par la forme, jamais par la teinte seule. */
export type TreeLook = "open" | "blocked" | "dormant" | "running" | "maxed" | "owned" | "missing";

export interface TreeNode<Id extends string = string> {
  readonly id: Id;
  readonly name: string;
  readonly level: number;
  readonly max: number;
  readonly look: TreeLook;
  readonly favoured: boolean;
  readonly glyph: TreeGlyph;
  /** L'étiquette de papier accrochée sous le médaillon (« 2/10 », « Dormante »), ou rien. */
  readonly tag: string | null;
  /** Le mot sous l'étiquette (« S’exprime »), ou rien. */
  readonly caption: string | null;
  /** Ce que dit le lecteur d'écran : le nom, le niveau, l'état. */
  readonly label: string;
  readonly testId: string;
}

export interface TreeBranch<Id extends string = string> {
  readonly id: string;
  readonly name: string;
  readonly testId: string;
  /** Un compte à côté du nom de la branche (« 2/3 » gènes), ou rien. */
  readonly count: string | null;
  readonly countLabel: string | null;
  readonly nodes: readonly TreeNode<Id>[];
}

export interface Tree<Id extends string = string> {
  readonly trunk: string;
  readonly branches: readonly TreeBranch<Id>[];
}

/** Un texte à trous nommés : « {n}/{m} » devient « 2/10 ». */
export function fillText(text: string, holes: Readonly<Record<string, string | number>>): string {
  let out = text;
  for (const [name, value] of Object.entries(holes))
    out = out.replaceAll(`{${name}}`, String(value));
  return out;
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

const BRANCH_GLYPHS: Readonly<Record<EvolutionBranch, TreeGlyph>> = {
  combat: "attack",
  defense: "shield",
  harvest: "harvest",
};

function evolutionLook(state: PlayerState, id: EvolutionId): TreeLook {
  if (state.research?.evolution === id) return "running";
  const blocked = researchOffer(state, id).blocked;
  if (blocked === "dormant") return "dormant";
  if (blocked === "maxLevel") return "maxed";
  return blocked === null ? "open" : "blocked";
}

/** Ce que l'on dit d'une évolution, en plus de son niveau : son état, ou ce qui l'empêche. */
function evolutionState(
  state: PlayerState,
  lang: Lang,
  id: EvolutionId,
  favoured: boolean,
): string | null {
  const look = evolutionLook(state, id);
  if (look === "blocked") return evolutionBlockReason(state, lang, id);
  if (look === "running") {
    return translate(lang, favoured ? "tree.state.runningFavoured" : "tree.state.running");
  }
  if (look === "dormant") return translate(lang, "state.dormant");
  if (look === "maxed") return translate(lang, "tree.state.maxed");
  return favoured ? translate(lang, "label.favoured") : null;
}

function captionOf(lang: Lang, look: TreeLook): string | null {
  return look === "running" ? translate(lang, "tree.caption.running") : null;
}

function evolutionNode(state: PlayerState, lang: Lang, id: EvolutionId): TreeNode<EvolutionId> {
  const max = BALANCE.research.maxLevel;
  const level = state.evolutions[id];
  const look = evolutionLook(state, id);
  const favoured = seasonDraw(state.worldSeed).favoured.includes(id);
  const name = translate(lang, `evolution.${id}.name`);
  return {
    id,
    name,
    level,
    max,
    look,
    favoured,
    glyph: BRANCH_GLYPHS[BALANCE.evolutions[id].branch],
    // Une dormante ne monte pas cette saison : son étiquette dit pourquoi, pas son niveau.
    tag:
      look === "dormant"
        ? translate(lang, "tree.caption.dormant")
        : fillText(translate(lang, "tree.level"), { n: level, m: max }),
    caption: captionOf(lang, look),
    label: levelLabel(lang, name, level, max, evolutionState(state, lang, id, favoured)),
    testId: `evolution-${id}`,
  };
}

/** Les évolutions de la cellule : le Noyau en tronc, une branche par famille. */
export function evolutionTree(state: PlayerState, lang: Lang): Tree<EvolutionId> {
  return {
    trunk: translate(lang, "organelle.nucleus.name"),
    branches: EVOLUTION_BRANCHES.map((branch) => ({
      id: branch,
      name: translate(lang, `branch.${branch}`),
      testId: `branch-${branch}`,
      count: null,
      countLabel: null,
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
    favoured: false,
    glyph: DRILL_GLYPHS[id],
    tag: fillText(translate(lang, "tree.level"), { n: level, m: max }),
    caption: null,
    label: levelLabel(lang, name, level, max, maxed ? translate(lang, "tree.state.maxed") : null),
    testId: `drill-${id}`,
  };
}

/** La recherche militaire : la Pouponnière en tronc, une seule branche. */
export function drillTree(state: PlayerState, lang: Lang): Tree<DrillId> {
  const trunk = translate(lang, "organelle.nursery.name");
  const nodes = DRILL_IDS.map((id) => drillNode(state, lang, id));
  const branch = { id: "drills", name: translate(lang, "research.part.troops"), nodes };
  return {
    trunk,
    branches: [{ ...branch, testId: "drills-branch", count: null, countLabel: null }],
  };
}

function geneNode(state: PlayerState, lang: Lang, id: MutationId): TreeNode<MutationId> {
  const owned = state.mutations.includes(id);
  const name = translate(lang, `mutation.${id}.name`);
  return {
    id,
    name,
    level: owned ? 1 : 0,
    max: 1,
    look: owned ? "owned" : "missing",
    favoured: false,
    glyph: "gene",
    tag: owned ? translate(lang, "tree.gene.tag") : null,
    caption: null,
    label: fillText(translate(lang, owned ? "tree.gene.owned" : "tree.gene.missing"), { name }),
    testId: `gene-${id}`,
  };
}

/**
 * Les gènes. Avant le palier des familles : une seule branche, celle des gènes portés (aucun :
 * pas d'arbre). Ensuite : une branche par famille, avec les gènes qui manquent encore.
 */
export function geneTree(state: PlayerState, lang: Lang, families: boolean): Tree<MutationId> {
  const trunk = translate(lang, "label.genome");
  if (!families) {
    const nodes = state.mutations.map((id) => geneNode(state, lang, id));
    const name = translate(lang, "research.part.genes");
    const branch = { id: "genes", name, testId: "gene-list", count: null, countLabel: null };
    return { trunk, branches: nodes.length === 0 ? [] : [{ ...branch, nodes }] };
  }
  const total = BALANCE.genes.lineageGenes;
  return {
    trunk,
    branches: GENE_FAMILIES.map((family) => {
      const owned = familyGenes(state, family);
      const name = translate(lang, `family.${family}.name`);
      return {
        id: family,
        name,
        testId: `family-${family}`,
        count: fillText(translate(lang, "tree.genes.count"), { n: owned, m: total }),
        countLabel: fillText(translate(lang, "tree.genes.countLabel"), {
          family: name,
          n: owned,
          m: total,
        }),
        nodes: MUTATION_IDS.filter((id) => BALANCE.mutations[id].family === family).map((id) =>
          geneNode(state, lang, id),
        ),
      };
    }),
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
    pick((node) => node.look === "owned") ??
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
function effectLine(lang: Lang, stat: StatId, now: number, next: number | null): string {
  const name = translate(lang, STAT_NAME_KEYS[stat]);
  if (next === null || now === 0) {
    return fillText(translate(lang, "tree.effect.now"), {
      stat: name,
      v: signedPercent(lang, next ?? now),
    });
  }
  return fillText(translate(lang, "tree.effect.next"), {
    stat: name,
    now: signedPercent(lang, now),
    next: signedPercent(lang, next),
  });
}

/** L'effet d'une évolution : ce qu'elle donne, et ce que donnera le niveau suivant. */
export function evolutionEffect(state: PlayerState, lang: Lang, id: EvolutionId): string {
  const level = state.evolutions[id];
  const last = researchOffer(state, id).blocked === "maxLevel";
  const now = evolutionBonus(state, id, level);
  const next = last ? null : evolutionBonus(state, id, level + 1);
  return effectLine(lang, BALANCE.evolutions[id].stat, now, next);
}

/** L'effet d'un pouvoir militaire : ce qu'il donne, et ce que donnera le niveau suivant. */
export function drillEffect(state: PlayerState, lang: Lang, id: DrillId): string {
  const level = state.drills[id];
  const last = drillOffer(state, id).blocked === "maxLevel";
  const next = last ? null : drillBonus(id, level + 1);
  return effectLine(lang, BALANCE.drills.powers[id].stat, drillBonus(id, level), next);
}

/** Ce qui empêche d'exprimer une évolution, dit au joueur ; rien si on peut la lancer. */
export function evolutionBlockReason(state: PlayerState, lang: Lang, id: EvolutionId) {
  const offer = researchOffer(state, id);
  if (offer.blocked === "dormant") return translate(lang, "state.dormant");
  if (offer.blocked === "maxLevel") return translate(lang, "tree.state.maxed");
  if (offer.blocked === "notBuilt") return translate(lang, "tree.state.notBuilt");
  if (offer.blocked === "needsNucleus") {
    return fillText(translate(lang, "state.needsNucleus"), { n: offer.toLevel });
  }
  return null;
}
