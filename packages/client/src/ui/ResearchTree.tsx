import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";
import { treeHeight } from "../game/researchTree";
import type { Tree, TreeBranch, TreeIcon, TreeNode } from "../game/researchTree";
import { FORK_HEIGHT, MEDALLION, forkPaths, medallionTicks, treeForm } from "../game/treeShape";
import { Glyph } from "./Glyph";
import { TreeGlyph, TreeLock } from "./TreeGlyph";
import "./ResearchTree.css";

/** Un style qui ne porte que les variables CSS de l'arbre : des nombres calculés. */
type TreeStyle = CSSProperties & Readonly<Record<`--research-tree-${string}`, number>>;

interface Props {
  readonly tree: Tree;
  /** Le médaillon montré en détail sous l'arbre. */
  readonly chosen: string | null;
  readonly onChoose: (id: string) => void;
  /** Le pictogramme du tronc (le Noyau, la Pouponnière…), s'il en a un. */
  readonly trunkIcon?: ReactNode;
  /**
   * L'arbre entier sur un écran (ADR 0120) : les noms ne s'écrivent pas sur l'arbre, la fiche
   * dessous dit celui qu'on a touché, et les médaillons mesurent 40 px.
   */
  readonly compact?: boolean;
}

/**
 * Une recherche dessinée comme un arbre gravé : le tronc en bas, une branche par famille, un
 * médaillon par recherche, son niveau sur une étiquette de papier. Toucher un médaillon le
 * choisit ; le détail se montre ailleurs. Tout ce qui est dit vient déjà mis en forme.
 */
export function ResearchTree({ tree, chosen, onChoose, trunkIcon, compact = false }: Props) {
  const count = tree.branches.length;
  const rows = treeHeight(tree);
  const style: TreeStyle = {
    "--research-tree-branches": count,
    "--research-tree-rows": rows,
  };
  return (
    <div
      className={`research-tree is-${treeForm(count)}${compact ? " is-compact" : ""}`}
      style={style}
    >
      <div className="research-tree-crown">
        {tree.branches.map((branch) => (
          <TreeBranchColumn
            key={branch.id}
            branch={branch}
            rows={rows}
            chosen={chosen}
            onChoose={onChoose}
            showNames={!compact}
          />
        ))}
      </div>
      <svg
        className="research-tree-fork"
        viewBox={`0 0 100 ${String(FORK_HEIGHT)}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {forkPaths(count).map((path, index) => (
          <path
            key={path}
            d={path}
            data-tone={tree.branches[index]?.glyph?.tone}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <p className="research-tree-trunk">
        {trunkIcon}
        <span>{tree.trunk}</span>
      </p>
    </div>
  );
}

/** Le rang d'un médaillon, compté depuis la cime. */
function rowStyle(row: number): TreeStyle {
  return { "--research-tree-row": row };
}

/** Une branche : son nom en bas, ses médaillons qui montent de la base vers la cime. */
function TreeBranchColumn(props: {
  readonly branch: TreeBranch;
  /** Le nombre de rangs de l'arbre : la première recherche va au rang du bas. */
  readonly rows: number;
  readonly chosen: string | null;
  readonly onChoose: (id: string) => void;
  readonly showNames: boolean;
}) {
  const { branch, rows, chosen, onChoose, showNames } = props;
  const nameId = useId();
  return (
    <section
      className="research-tree-branch"
      data-testid={branch.testId}
      data-tone={branch.glyph?.tone}
      aria-labelledby={nameId}
    >
      <h3 className="research-tree-branch-name" id={nameId}>
        {branch.glyph !== undefined && <EngravedIcon icon={branch.glyph} />}
        <span className="research-tree-branch-label">{branch.name}</span>
        {branch.count !== null && (
          <span className="research-tree-count" aria-label={branch.countLabel ?? undefined}>
            {branch.count}
          </span>
        )}
      </h3>
      <ol className="research-tree-nodes">
        {branch.nodes.map((node, index) => (
          <li key={node.id} style={rowStyle(rows - index)}>
            <TreeNodeButton
              node={node}
              showName={showNames}
              chosen={node.id === chosen}
              onChoose={onChoose}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Une icône gravée de l'arbre, à 20 px (G-05) : celle d'une branche, près de son nom ; celle
 * d'une évolution, au centre de son cercle. Son lavis porte la teinte de sa branche.
 */
function EngravedIcon({ icon }: { readonly icon: TreeIcon }) {
  return (
    <span className="research-tree-icon">
      <Glyph name={icon.name} layers={icon.layers} />
    </span>
  );
}

/**
 * Un médaillon : le nom au-dessus (sauf dans l'arbre compact), le cercle gradué, son dessin à
 * lui (gravé pour une évolution, au trait pour un pouvoir militaire), l'étiquette du niveau, un
 * mot si besoin.
 */
function TreeNodeButton(props: {
  readonly node: TreeNode;
  readonly showName: boolean;
  readonly chosen: boolean;
  readonly onChoose: (id: string) => void;
}) {
  const { node, showName, chosen, onChoose } = props;
  const { size, center, radius } = MEDALLION;
  return (
    <button
      type="button"
      className={`research-tree-node is-${node.look}${chosen ? " is-chosen" : ""}`}
      aria-pressed={chosen}
      aria-label={node.label}
      data-testid={node.testId}
      data-level={node.level}
      onClick={() => {
        onChoose(node.id);
      }}
    >
      {showName && (
        <span className="research-tree-name">
          <span>{node.name}</span>
        </span>
      )}
      <span className="research-tree-face">
        <svg className="research-tree-medallion" viewBox={`0 0 ${String(size)} ${String(size)}`}>
          {node.look === "running" && (
            <circle className="research-tree-outer" cx={center} cy={center} r={radius + 3.2} />
          )}
          <circle className="research-tree-disc" cx={center} cy={center} r={radius} />
          {medallionTicks(node.level, node.max).map((tick) => (
            <line
              key={`${String(tick.x1)}-${String(tick.y1)}`}
              className={tick.done ? "research-tree-tick is-done" : "research-tree-tick"}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
            />
          ))}
          {node.glyph !== null && <TreeGlyph glyph={node.glyph} />}
          {node.look === "blocked" && <TreeLock />}
        </svg>
        {node.icon !== null && <EngravedIcon icon={node.icon} />}
      </span>
      {node.tag !== null && <span className="research-tree-tag">{node.tag}</span>}
      <span className="research-tree-caption">{node.caption}</span>
    </button>
  );
}
