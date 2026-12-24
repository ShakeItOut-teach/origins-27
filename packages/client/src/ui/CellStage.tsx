import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import { useMemo } from "react";
import type { ReactNode } from "react";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { flagLook } from "../game/flagLook";
import { noteGesture } from "../game/gestures";
import {
  menuChoice,
  NucleusMenuContext,
  NucleusMenuShown,
  menuEntries,
  menuTrigger,
} from "../game/nucleusMenu";
import type { MenuEntry, OpenMenu, SlidePanel } from "../game/nucleusMenu";
import { useKeptOpen } from "../game/keptOpen";
import { ARRANGE_OPENS_WITH, TABLE_OPENS_WITH, cellParts, tipPending } from "../game/slideLook";
import { cellSlots } from "../game/cellSlots";
import { AimedSlot } from "../game/aimedSlot";
import { canStep, nextStep } from "../game/slideSteps";
import { useHold } from "../game/useHold";
import { useCellView, useSlideLook, useSlideTip } from "../game/useSlideLook";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { Slide } from "./Slide";
import { BuildQueue, CellLegend, NextStep, NucleusMenu, SlideTable } from "./SlideParts";
import "./CellStage.css";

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
  readonly waiting?: Partial<Record<Rubric, Waiting>> | undefined;
  /** La cellule vivante. */
  readonly children: ReactNode;
}

/** La légende de la figure ; l'échelle, à sa place dans la phrase, garde son trait. */
function Caption({ text, scale }: { readonly text: string; readonly scale: string }) {
  const [before = "", after = ""] = text.split("{s}");
  return (
    <p className="lens-caption" data-testid="cell-caption">
      {before}
      <span className="cell-scale" data-testid="cell-scale">
        {scale}
      </span>
      {after}
    </p>
  );
}

/**
 * L'onglet Cellule (ADR 0134, 0150) : la lame et sa cellule, ou le tableau des organites ; dessous,
 * le « ? » de sa légende (G-60), le prochain pas et la file des chantiers. Un appui long sur le noyau ouvre son menu : la vue en
 * tableau, les couleurs, le fond, remettre en place. La cellule vivante reste montée dans les deux
 * vues : la cacher ne l'arrête pas, elle ne se recharge pas. La page tient dans l'écran et ne défile
 * jamais : la lame y prend la place qui reste (ADR 0149).
 */
export function CellStage(props: Props) {
  const { state, lang, shown, onPick, onOpen, onUnqueue, waiting, children } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [view, setView] = useCellView();
  const [look, saveLook] = useSlideLook();
  const [tip, markTip] = useSlideTip();
  const [menu, setMenu] = useKeptOpen<HTMLElement>(shown);
  const entries = menuEntries(state.tier, view);
  const parts = cellParts(shown, isVisible(TABLE_OPENS_WITH, state.tier), view);
  // La lame quittée, son réglage se ferme pour de bon (G-18).
  const [panel, setPanel] = useKeptOpen<SlidePanel>(parts.slide);
  // Le menu ouvert est compté une fois (règle C-17), et l'astuce de l'appui long l'apprend.
  const openMenu: OpenMenu | null =
    shown && entries.length > 0
      ? (trigger) => {
          if (menu === null) noteGesture("nucleusMenu");
          markTip("menu");
          setMenu(trigger);
        }
      : null;
  const tableHold = useHold(openMenu);
  // Le prochain pas, une fois par rendu et seulement à l'écran ; le tableau, ce qui est possible
  // maintenant, seulement ouvert (F-16).
  const step = useMemo(() => (shown ? nextStep(state) : null), [shown, state]);
  const ready = useMemo(
    () =>
      new Set(
        parts.table ? cellSlots(state).flatMap((s) => (canStep(state, s.id) ? [s.id] : [])) : [],
      ),
    [parts.table, state],
  );
  const choose = (entry: MenuEntry): void => {
    const choice = menuChoice(entry, look);
    noteGesture(choice.gesture);
    setMenu(null);
    setView(choice.view);
    if (choice.look !== null) saveLook(choice.look);
    setPanel(choice.panel);
  };
  // La phrase de l'appui long se pose sur la lame, sans prendre de place (ADR 0152).
  const away = flagLook({ away: !shown });
  const tipShown = parts.slide && isVisible(ARRANGE_OPENS_WITH, state.tier) && tipPending(tip);
  return (
    <NucleusMenuContext value={openMenu}>
      <NucleusMenuShown value={menu !== null}>
        <AimedSlot value={step?.id ?? null}>
          <div
            className={`cell-stage ${away.className}`.trim()}
            data-testid="cell-stage"
            {...away.data}
          >
            <Slide
              state={state}
              lang={lang}
              shown={parts.slide}
              onPick={onPick}
              aimed={step?.id ?? null}
              waiting={waiting}
              look={look}
              onLook={saveLook}
              panel={panel}
              onPanel={setPanel}
              onLift={() => {
                markTip("lift");
              }}
              tip={tipShown ? t("slide.tip") : null}
            >
              {children}
            </Slide>
            {menu !== null && openMenu !== null && (
              <NucleusMenu
                lang={lang}
                entries={entries}
                anchor={menu}
                onChoose={choose}
                onClose={() => {
                  setMenu(null);
                }}
              />
            )}
            {shown && (
              <>
                {parts.table && (
                  <SlideTable
                    state={state}
                    lang={lang}
                    onPick={onPick}
                    onSlide={() => {
                      noteGesture("slideFromTable");
                      setView("world");
                    }}
                    hold={tableHold}
                    trigger={menuTrigger(openMenu, menu !== null)}
                    Glyph={OrganelleGlyph}
                    ready={ready}
                    waiting={waiting}
                  />
                )}
                {/* La légende et son « ? », sur une seule ligne ; l'échelle quitte la cellule pour la
                légende (ADR 0150, 0151, 0149). */}
                <div className="cell-foot" data-testid="cell-foot">
                  {!parts.table && <Caption text={t("slide.caption")} scale={t("slide.scale")} />}
                  {isVisible("buildSlots", state.tier) && (
                    <CellLegend {...{ state, lang, waiting }} table={parts.table} />
                  )}
                </div>
                <div className="cell-more" data-testid="cell-more">
                  <NextStep step={step} lang={lang} onOpen={onOpen} Glyph={OrganelleGlyph} />
                  <BuildQueue state={state} lang={lang} onUnqueue={onUnqueue} />
                </div>
              </>
            )}
          </div>
        </AimedSlot>
      </NucleusMenuShown>
    </NucleusMenuContext>
  );
}
