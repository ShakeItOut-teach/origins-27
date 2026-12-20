import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Point } from "../game/cutLayout";
import type { CutMemory } from "../game/cutMemory";
import { beingsKey, keyMemo, oceanBeings } from "../game/cutCrowd";
import type { Being } from "../game/cutCrowd";
import { CUT_MENU_GESTURES } from "../game/cutMenu";
import { cutScene, targetAt } from "../game/cutScene";
import { noteGesture } from "../game/gestures";
import { SHOW_ALL } from "../game/mapFilter";
import { useFocusSpot } from "../game/mapFocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen } from "../game/unlock";
import { useCutThread } from "../game/useCut";
import { useCutCamera } from "../game/useCutCamera";
import { zoomLevel } from "../game/cutZoom";
import { CutControls } from "./CutControls";
import { CutLame } from "./CutLame";
import { CutMenu } from "./CutMenu";
import { CutMomentCard } from "./CutMomentCard";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
import "./OceanCut.css";
import "./CutChrome.css";

const NO_BEINGS: readonly Being[] = [];

/** L'astuce d'un appui long qui n'a pas encore servi (G-19) : sur votre cellule, puis sur l'eau. */
function tipOf(memory: CutMemory, moving: boolean): "cut.tip" | "cut.tipWater" | null {
  if (!memory.held) return "cut.tip";
  return moving && !memory.picked ? "cut.tipWater" : null;
}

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
 * Un appui long sur sa cellule montre la carte en tableau ; sur l'eau, il choisit une case.
 */
export function OceanCut(props: Props) {
  const { state, lang, hidden } = props;
  const { showPrey, showWorld, showPredators } = props;
  const show = useMemo(
    () => ({ prey: showPrey, world: showWorld, predators: showPredators }),
    [showPrey, showWorld, showPredators],
  );
  const thread = useCutThread(state.zone, show.world, hidden);
  const [open, setOpen] = useState<CutOpen | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [filter, setFilter] = useState(SHOW_ALL);
  const [mark, setMark] = useState<Point | null>(null);
  // La scène ne change qu'avec la partie, ce qui est montré et les calques : pas au défilement,
  // qui redessine la vue à chaque image (F-16).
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
  const goTo = (spot: Point): void => {
    setMark(spot);
    camera.goCell(spot);
  };
  // Un rapport demande une case : la fiche de l'organisme qui s'y trouve, ou la case marquée.
  const focus = useRef(goTo);
  focus.current = (spot) => {
    const found = targetAt(scene.placed, spot);
    if (found !== null) setOpen({ type: "target", id: found.id });
    else if (show.world) goTo(spot);
  };
  useFocusSpot(
    useCallback((spot) => {
      focus.current(spot);
    }, []),
  );
  const moving = show.world && isOrderOpen("moveCell", state.tier);
  const openMenu = (trigger: HTMLElement): void => {
    thread.noteHeld();
    noteGesture("cutMenu");
    setMenu(trigger);
  };
  return (
    <section
      className={`cut${show.world ? " is-ocean" : ""}`}
      data-testid="map"
      aria-label={translate(lang, "cut.label")}
      hidden={hidden}
    >
      {table ? (
        <CutTable state={state} lang={lang} show={show} onOpen={setOpen} onMenu={openMenu} />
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
          />
        </>
      )}
      {menu !== null && (
        <CutMenu
          lang={lang}
          state={state}
          view={thread.memory.view}
          anchor={menu}
          onChoose={(entry) => {
            setMenu(null);
            noteGesture(CUT_MENU_GESTURES[entry]);
            if (entry === "move") setOpen({ type: "move" });
            else thread.setView(entry === "table" ? "table" : "cut");
          }}
          onClose={() => {
            setMenu(null);
          }}
        />
      )}
      {!hidden && open !== null && <CutSheets {...props} open={open} onOpen={setOpen} />}
      {!hidden && moment !== null && (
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
    </section>
  );
}
