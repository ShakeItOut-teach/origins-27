import { familyGenes, hasLineage } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { traitWord } from "../game/geneGrid";
import type { GeneCell, GeneLook } from "../game/geneGrid";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TreeDetail } from "./TreeDetail";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cell: GeneCell;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  /** Ce qu'attend sa ligne, si elle est fermée. */
  readonly opens: string | null;
}

const STATE_TEXTS: Readonly<Record<Exclude<GeneLook, "locked">, TextKey>> = {
  owned: "genes.detail.owned",
  picked: "genes.detail.picked",
  open: "genes.detail.open",
  discarded: "genes.detail.discarded",
};

/**
 * Le détail du gène touché, sous la grille (ADR 0112) : ce qu'il fait, son état (pris, touché,
 * libre, écarté, ou ce qu'attend sa ligne) ; à partir du palier des familles, sa famille et sa
 * lignée, que trois gènes de la même colonne ouvrent. Elle est posée dans la page : la grille
 * reste entière à l'écran.
 */
export function GeneDetail({ state, lang, cell, families, opens }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const status = cell.look === "locked" ? (opens ?? "") : t(STATE_TEXTS[cell.look]);
  return (
    <TreeDetail
      title={t(`mutation.${cell.id}.name`)}
      tag={cell.trait === null ? null : traitWord(cell.trait, lang)}
      testId="gene-detail"
      still
    >
      <p className="tree-detail-effect">{t(`mutation.${cell.id}.effect`)}</p>
      <p className="tree-detail-note" data-testid="gene-detail-state">
        {status}
      </p>
      {families && <FamilyLines state={state} lang={lang} cell={cell} />}
    </TreeDetail>
  );
}

/** La famille du gène, et la lignée que ses gènes ouvrent, un par ligne. */
function FamilyLines({ state, lang, cell }: Pick<Props, "state" | "lang" | "cell">) {
  const t = (key: TextKey): string => translate(lang, key);
  const family = BALANCE.mutations[cell.id].family;
  const lineage = hasLineage(state, family);
  return (
    <div
      className="tree-detail-family"
      data-testid={`family-detail-${family}`}
      data-genes={familyGenes(state, family)}
    >
      <p className="tree-detail-effect">
        {fillText(t("tree.gene.family"), { name: t(`family.${family}.name`) })}
      </p>
      <p className={`family-line${lineage ? " is-on" : ""}`}>
        <span>
          {fillText(t(lineage ? "tree.family.lineageOpen" : "tree.family.lineage"), {
            text: t(`lineage.${family}.text`),
          })}
        </span>
      </p>
      {!lineage && (
        <p className="tree-detail-note">
          {fillText(t("genes.detail.lineageHow"), {
            n: formatCount(BALANCE.genes.lineageGenes, lang),
          })}
        </p>
      )}
    </div>
  );
}
