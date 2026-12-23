import { familyGenes, hasLineage } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { geneEffectFact, geneFloorText } from "../game/geneFacts";
import { traitWord } from "../game/geneGrid";
import type { GeneCell, GeneLook } from "../game/geneGrid";
import { shareText } from "../game/mutationShares";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { TreeDetail } from "./TreeDetail";
import "./GeneDetail.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cell: GeneCell;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  /** Ce qu'attend sa ligne, si elle est fermée. */
  readonly opens: string | null;
  readonly share: number | undefined;
}

const STATE_TEXTS: Readonly<Record<Exclude<GeneLook, "locked">, TextKey>> = {
  owned: "genes.detail.owned",
  picked: "genes.detail.picked",
  open: "genes.detail.open",
  discarded: "genes.detail.discarded",
};

export function GeneDetail({ state, lang, cell, families, opens, share }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const status = cell.look === "locked" ? (opens ?? "") : t(STATE_TEXTS[cell.look]);
  const free = cell.look === "open" || cell.look === "picked";
  const floor = free ? geneFloorText(state, lang, cell.id) : null;
  return (
    <TreeDetail
      title={t(`mutation.${cell.id}.name`)}
      tag={cell.trait === null ? null : traitWord(cell.trait, lang)}
      testId="gene-detail"
      still
    >
      <p className="tree-detail-effect gene-detail-effect">
        {cell.look !== "locked" && <FactView fact={geneEffectFact(lang, cell.id)} />}
        <span>{t(`mutation.${cell.id}.effect`)}</span>
      </p>
      {floor !== null && (
        <p className="tree-detail-note" data-testid="gene-floor">
          {floor}
        </p>
      )}
      <p className="tree-detail-note" data-testid="gene-detail-state">
        {status}
      </p>
      {share !== undefined && (
        <p className="tree-detail-note" data-testid="gene-share">
          {shareText(share, lang)}
        </p>
      )}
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
            text: fillText(t(`lineage.${family}.text`), {
              n: formatCount(Math.abs(BALANCE.lineages[family].percent), lang),
            }),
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
