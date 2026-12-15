import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";
import { treeHeight } from "../game/researchTree";
import type { Tree, TreeBranch, TreeNode } from "../game/researchTree";
import { FORK_HEIGHT, MEDALLION, forkPaths, medallionTicks, treeForm } from "../game/treeShape";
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
}

/**
 * Une recherche dessinée comme un arbre gravé : le tronc en bas, une branche par famille, un
 * médaillon par recherche, son niveau sur une étiquette de papier. Toucher un médaillon le
 * choisit ; le détail se montre ailleurs. Tout ce qui est dit vient déjà mis en forme.
 */
export function ResearchTree({ tree, chosen, onChoose, trunkIcon }: Props) {
  const count = tree.branches.length;
  const rows = treeHeight(tree);
  const style: TreeStyle = {
    "--research-tree-branches": count,
    "--research-tree-rows": rows,
  };
  return (
    <div className={`research-tree is-${treeForm(count)}`} style={style}>
      <div className="research-tree-crown">
        {tree.branches.map((branch) => (
          <TreeBranchColumn
            key={branch.id}
            branch={branch}
            rows={rows}
            chosen={chosen}
            onChoose={onChoose}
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
            data-glyph={tree.branches[index]?.glyph}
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
}) {
  const { branch, rows, chosen, onChoose } = props;
  const nameId = useId();
  return (
    <section
      className="research-tree-branch"
      data-testid={branch.testId}
      data-glyph={branch.glyph}
      aria-labelledby={nameId}
    >
      <h3 className="research-tree-branch-name" id={nameId}>
        {branch.glyph !== undefined && (
          <svg
            className="research-tree-branch-glyph"
            viewBox="13.2 13.2 21.6 21.6"
            aria-hidden="true"
          >
            <TreeGlyph glyph={branch.glyph} />
          </svg>
        )}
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
            <TreeNodeButton node={node} chosen={node.id === chosen} onChoose={onChoose} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Un médaillon : le nom au-dessus, le cercle gradué, l'étiquette du niveau, un mot si besoin. */
function TreeNodeButton(props: {
  readonly node: TreeNode;
  readonly chosen: boolean;
  readonly onChoose: (id: string) => void;
}) {
  const { node, chosen, onChoose } = props;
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
      <span className="research-tree-name">
        <span>{node.name}</span>
      </span>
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
        <TreeGlyph glyph={node.glyph} />
        {node.look === "blocked" && <TreeLock />}
      </svg>
      {node.tag !== null && <span className="research-tree-tag">{node.tag}</span>}
      <span className="research-tree-caption">{node.caption}</span>
    </button>
  );
}
