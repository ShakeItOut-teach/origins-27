import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { noteGesture } from "../game/gestures";
import { TABLE_OPENS_WITH, cellParts } from "../game/slideLook";
import type { CellView } from "../game/slideLook";
import { useCellView } from "../game/useSlideLook";
import { BuildQueue } from "./BuildQueue";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { Slide } from "./Slide";
import { CellViewSwitch, NextStep, SlideTable } from "./SlideParts";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La Cellule est-elle l'onglet ouvert, sur sa lame ? Sinon, seule la cellule reste, à part. */
  readonly shown: boolean;
  /** Un organite touché, sur la lame ou dans le tableau : sa page, ou sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
  /** Ouvre la fiche d'un organite. */
  readonly onOpen: (id: OrganelleId) => void;
  readonly onUnqueue: () => void;
  /** La cellule vivante. */
  readonly children: ReactNode;
}

/**
 * L'onglet Cellule (ADR 0134) : en haut, la bascule Lame ⇄ Tableau ; la lame et sa cellule, ou le
 * tableau des organites ; dessous, le prochain pas et la file des chantiers. La cellule vivante
 * reste montée dans les deux vues : la cacher ne l'arrête pas, elle ne se recharge pas.
 */
export function CellStage({ state, lang, shown, onPick, onOpen, onUnqueue, children }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [view, setView] = useCellView();
  const pickView = (next: CellView): void => {
    // La vue Tableau ouverte est comptée (règle C-17).
    if (next === "table" && view !== "table") noteGesture("cellTable");
    setView(next);
  };
  const parts = cellParts(shown, isVisible(TABLE_OPENS_WITH, state.tier), view);
  return (
    <>
      {parts.switch && <CellViewSwitch lang={lang} view={view} onView={pickView} />}
      <Slide state={state} lang={lang} shown={parts.slide} onPick={onPick}>
        {children}
      </Slide>
      {shown && (
        <>
          {parts.table ? (
            <SlideTable state={state} lang={lang} onPick={onPick} Glyph={OrganelleGlyph} />
          ) : (
            <p className="lens-caption" data-testid="cell-caption">
              {t("label.cellFigure")}
            </p>
          )}
          <NextStep state={state} lang={lang} onOpen={onOpen} Glyph={OrganelleGlyph} />
          <BuildQueue state={state} lang={lang} onUnqueue={onUnqueue} />
        </>
      )}
    </>
  );
}
