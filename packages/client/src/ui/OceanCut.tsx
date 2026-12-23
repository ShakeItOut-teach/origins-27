import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { memo, useCallback, useMemo, useRef, useState } from "react";

import { tipOf } from "../game/cutMemory";
import { beingsKey, keyMemo, oceanBeings } from "../game/cutCrowd";
import type { Being } from "../game/cutCrowd";
import { CUT_MENU_FOCUS, CUT_MENU_GESTURES } from "../game/cutMenu";
import { cutScene, targetAt } from "../game/cutScene";
import type { CutTarget } from "../game/cutTargets";
import { noteGesture } from "../game/gestures";
import { useKeptOpen } from "../game/keptOpen";
import { SHOW_ALL } from "../game/mapFilter";
import { focusMove, useFocusSpot } from "../game/mapFocus";
import { refocus } from "../game/refocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import { useCutThread } from "../game/useCut";
import type { CutThread } from "../game/useCut";
import { useCutCamera } from "../game/useCutCamera";
import { useSeeThrough } from "../game/cutSeeThrough";
import { zoomLevel } from "../game/cutZoom";
import { AutoHarvestWindow } from "./AutoHarvestWindow";
import { CutControls } from "./CutControls";
import { CutLame } from "./CutLame";
import { CutMenu } from "./CutMenu";
import { CutMomentCard } from "./CutMomentCard";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
import type { CutSort } from "./CutTable";
import "./SideShape.css";
import "./OceanCut.css";
import "./CutChrome.css";

const NO_BEINGS: readonly Being[] = [];

interface Props {
  /** La carte reste en place quand on regarde ailleurs : elle est seulement cachée. */
  readonly hidden: boolean;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly showPrey: boolean;
  /** L'océan : avant son palier, la coupe n'est que la goutte, la zone du joueur. */
  readonly showWorld: boolean;
  readonly showPredators: boolean;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
  /** Toucher sa propre cellule ramène à la lame. */
  readonly onHome: () => void;
}

/**
 * L'onglet Carte en v3 (ADR 0143) : la coupe de l'océan, déroulé autour de votre cellule, chaque
 * être à sa case et cerné de sa couleur. La goutte est la zone du joueur : quand l'océan s'ouvre,
 * elle devient l'océan, avec ses outils (zoom, règle, « Aller à », calques, case où déménager).
 * Un appui long sur sa cellule ouvre le menu de la carte ; sur l'eau, il choisit une case.
 */
function OceanCutView(props: Props) {
  const { state, lang, hidden } = props;
  const { showPrey, showWorld, showPredators } = props;
  const show = useMemo(
    () => ({ prey: showPrey, world: showWorld, predators: showPredators }),
    [showPrey, showWorld, showPredators],
  );
  const thread = useCutThread(state.zone, show.world, hidden);
  const [open, setOpen] = useKeptOpen<CutOpen>(!hidden);
  const [menu, setMenu] = useKeptOpen<HTMLElement>(!hidden);
  const [notice, setNotice] = useState(false);
  const [filter, setFilter] = useState(SHOW_ALL);
  const [mark, setMark] = useState<OceanCell | null>(null);
  const [map, setMap] = useState<HTMLElement | null>(null);
  // Le tri du tableau survit à la carte cachée, où le tableau n'est plus rendu (F-16).
  const [sort, setSort] = useState<CutSort>("trip");
  // La scène se refait au tic, avec la partie, ce qui est montré et les calques ; jamais au
  // défilement ni au zoom, qui redessinent la vue à chaque image (F-16).
  const scene = useMemo(() => cutScene(state, show, filter), [state, show, filter]);
  const moment = thread.moment;
  const old = moment?.type === "ascent" ? scene.bands.find((b) => b.zone === moment.from) : null;
  const table = thread.memory.view === "table";
  const camera = useCutCamera(scene.frame, show.world, {
    hidden: hidden || table,
    fromR: old ? (old.rFrom + old.rTo) / 2 : null,
    key: `${String(state.zone)}:${String(scene.frame.r0)}`,
  });
  // Dézoomée, la coupe montre tout l'océan (ADR 0143) : calculé seulement à ce zoom, et refait
  // seulement quand sa clé change (la minute, la zone, les calques), pas à chaque tic (F-16).
  const [oceanMemo] = useState(() => keyMemo<readonly Being[]>());
  const beings =
    zoomLevel(camera.k) === "far"
      ? oceanMemo(beingsKey(state, show, filter, scene.frame), () =>
          oceanBeings(state, show, filter, scene.frame, scene.placed),
        )
      : NO_BEINGS;
  const goTo = (spot: OceanCell): void => {
    setMark(spot);
    camera.goCell(spot);
  };
  // Un rapport demande une case : la fiche de l'organisme qui s'y trouve, ou la case marquée.
  // Un simple cadrage (la bande d'attaque, ADR 0102) centre la coupe sans poser de marque.
  const focus = useRef<(spot: OceanCell, marked: boolean) => void>(() => undefined);
  focus.current = (spot, marked) => {
    const move = focusMove(marked, targetAt(scene.placed, spot)?.id ?? null, show.world);
    if (move?.kind === "open") setOpen({ type: "target", id: move.id });
    else if (move?.kind === "center") camera.goCell(spot);
    else if (move?.kind === "mark") goTo(spot);
  };
  // La case attend la coupe montrée et mesurée : après son atterrissage, jamais écrasée par lui.
  useFocusSpot(
    useCallback((spot, marked) => {
      focus.current(spot, marked);
    }, []),
    hidden || (!table && !camera.view.measured),
  );
  // Ce qui est devant (le nom d'une zone, l'astuce) se laisse traverser quand un être passe dessous.
  useSeeThrough(hidden ? null : map, camera.scroller);
  const moving = show.world && isOrderOpen("moveCell", state.tier);
  const openMenu = (trigger: HTMLElement): void => {
    thread.noteHeld();
    noteGesture("cutMenu");
    setMenu(trigger);
  };
  return (
    <>
      <section
        className={`cut${show.world ? " is-ocean" : ""}`}
        ref={setMap}
        data-testid="map"
        aria-label={translate(lang, "cut.label")}
        hidden={hidden}
      >
        {table ? (
          // Cachée, la carte ne calcule pas un tableau que personne ne voit (F-16).
          !hidden && (
            <CutTable
              state={state}
              lang={lang}
              show={show}
              sort={sort}
              menuShown={menu !== null}
              onSort={setSort}
              onOpen={setOpen}
              onMenu={openMenu}
              onCut={() => {
                noteGesture("cutMenuCut");
                thread.setView("cut");
                refocus(CUT_MENU_FOCUS.cut, { preventScroll: true });
              }}
            />
          )
        ) : (
          <>
            <div className="cut-scroll" ref={camera.frame} data-testid="cut">
              <CutLame
                {...props}
                scene={scene}
                k={camera.k}
                beings={beings}
                world={show.world}
                mark={mark}
                menuShown={menu !== null}
                onOpen={setOpen}
                onMenu={openMenu}
                onPick={
                  moving
                    ? (cell) => {
                        thread.notePicked();
                        noteGesture("cutPickCell");
                        setMark(cell);
                        setOpen({ type: "cell", cell });
                      }
                    : null
                }
              />
            </div>
            <CutControls
              {...props}
              world={show.world}
              bands={scene.bands}
              camera={camera}
              filter={filter}
              tip={tipOf(thread.memory, moving)}
              onFilter={setFilter}
              onGoTo={goTo}
              onAutoNotice={() => {
                setNotice(true);
              }}
              onMarches={() => {
                setOpen({ type: "marches" });
              }}
            />
          </>
        )}
      </section>
      <CutOverlays
        {...props}
        thread={thread}
        menu={menu}
        open={open}
        found={open?.type === "target" ? shownTarget(scene.placed, open.id) : null}
        notice={notice}
        onMenu={setMenu}
        onOpen={setOpen}
        onNoticeClose={() => {
          setNotice(false);
        }}
      />
    </>
  );
}

/** La cible ouverte, si la coupe la montre déjà : la fiche n'a pas à refaire toute la liste. */
function shownTarget(
  placed: readonly { readonly target: CutTarget }[],
  id: string,
): CutTarget | null {
  return placed.find((entry) => entry.target.id === id)?.target ?? null;
}

export function CutOverlays(
  props: Props & {
    readonly thread: CutThread;
    readonly menu: HTMLElement | null;
    readonly open: CutOpen | null;
    readonly found: CutTarget | null;
    readonly notice: boolean;
    readonly onMenu: (menu: HTMLElement | null) => void;
    readonly onOpen: (open: CutOpen | null) => void;
    readonly onNoticeClose: () => void;
  },
) {
  const { state, lang, hidden, thread, open } = props;
  const moment = thread.moment;
  return (
    <>
      {props.menu !== null && (
        <CutMenu
          lang={lang}
          state={state}
          view={thread.memory.view}
          anchor={props.menu}
          onChoose={(entry) => {
            props.onMenu(null);
            noteGesture(CUT_MENU_GESTURES[entry]);
            if (entry === "move") props.onOpen({ type: "move" });
            else thread.setView(entry === "table" ? "table" : "cut");
          }}
          onClose={() => {
            props.onMenu(null);
          }}
        />
      )}
      {open !== null && <CutSheets {...props} open={open} found={props.found} />}
      {!hidden && props.notice && <AutoHarvestWindow lang={lang} onClose={props.onNoticeClose} />}
      {!hidden && open === null && props.menu === null && !props.notice && moment !== null && (
        <CutMomentCard
          state={state}
          lang={lang}
          moment={moment}
          onClose={thread.endMoment}
          onHome={() => {
            thread.endMoment();
            props.onHome();
          }}
        />
      )}
    </>
  );
}

/**
 * La carte, cachée sur un autre onglet, ne se refait pas à chaque tic (F-16) : tant qu'elle reste
 * cachée, rien ne la rend ; elle reste montée, son défilement et son zoom intacts, et un seul rendu
 * la remet à jour quand elle se montre.
 */
export const OceanCut = memo(OceanCutView, (prev, next) => prev.hidden && next.hidden);
