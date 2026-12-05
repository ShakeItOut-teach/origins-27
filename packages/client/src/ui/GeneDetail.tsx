import { familyGenes, familyTroop, genesMissing, hasLineage } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_ROLE_KEYS } from "@o27/data";
import type { MutationId, TextKey, TroopId } from "@o27/data";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { TreeDetail } from "./TreeDetail";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: MutationId;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
}

/**
 * Le détail d'un gène, sous l'arbre : ce qu'il fait, s'il est porté ; à partir du palier des
 * familles, ce que sa famille ouvre (une cellule fille à deux gènes, une lignée à trois).
 */
export function GeneDetail({ state, lang, id, families }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.mutations.includes(id);
  return (
    <TreeDetail title={t(`mutation.${id}.name`)} tag={null} badge={null} testId="gene-detail">
      <p className="tree-detail-effect">{t(`mutation.${id}.effect`)}</p>
      <p className="tree-detail-note">
        {owned ? t("tree.gene.ownedText") : t("tree.gene.missingText")}
      </p>
      {families && <FamilyLines state={state} lang={lang} id={id} />}
    </TreeDetail>
  );
}

/** Ce que la famille du gène ouvre : la cellule fille de rang 2, puis la lignée. */
function FamilyLines({ state, lang, id }: Omit<Props, "families">) {
  const t = (key: TextKey): string => translate(lang, key);
  const family = BALANCE.mutations[id].family;
  const lineage = hasLineage(state, family);
  const troop = familyTroop(family);
  return (
    <div
      className="tree-detail-family"
      data-testid={`family-detail-${family}`}
      data-genes={familyGenes(state, family)}
    >
      <p className="tree-detail-effect">
        {fillText(t("tree.gene.family"), { name: t(`family.${family}.name`) })}
      </p>
      {troop !== null && <FamilyTroop state={state} lang={lang} troop={troop} />}
      <p className={`family-line${lineage ? " is-on" : ""}`}>
        <span>
          {fillText(t(lineage ? "tree.family.lineageOpen" : "tree.family.lineage"), {
            text: t(`lineage.${family}.text`),
          })}
        </span>
      </p>
    </div>
  );
}

/** La cellule fille que les premiers gènes de la famille ouvrent : son nom, puis son rôle. */
function FamilyTroop(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
}) {
  const { state, lang, troop } = props;
  const open = genesMissing(state, troop) === 0;
  const role = TROOP_ROLE_KEYS[troop];
  return (
    <p className={open ? "family-line is-on" : "family-line"}>
      <TroopIcon id={troop} />
      <span className="tree-detail-troop">
        <span>
          {fillText(translate(lang, "tree.family.troop"), {
            n: BALANCE.troops[troop].genes,
            troop: translate(lang, `troop.${troop}.name`),
          })}
        </span>
        {role !== null && <small>{translate(lang, role)}</small>}
      </span>
    </p>
  );
}
