import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { BuildQueue } from "./BuildQueue";
import { Slide } from "./Slide";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La Cellule est-elle l'onglet ouvert, sur sa lame ? Sinon, seule la cellule reste, à part. */
  readonly shown: boolean;
  /** Un organite touché, sur la lame : sa page, ou sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
  readonly onUnqueue: () => void;
  /** La cellule vivante. */
  readonly children: ReactNode;
}

/**
 * L'onglet Cellule (ADR 0134) : la lame et sa cellule, sa légende, puis la file des chantiers. La
 * cellule vivante reste montée ailleurs : la cacher ne l'arrête pas, elle ne se recharge pas.
 */
export function CellStage({ state, lang, shown, onPick, onUnqueue, children }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <Slide state={state} lang={lang} shown={shown} onPick={onPick}>
        {children}
      </Slide>
      {shown && (
        <>
          <p className="lens-caption" data-testid="cell-caption">
            {t("label.cellFigure")}
          </p>
          <BuildQueue state={state} lang={lang} onUnqueue={onUnqueue} />
        </>
      )}
    </>
  );
}
