import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useCallback, useRef, useState } from "react";
import { cutHeight } from "../game/cutLayout";
import { cutScene, targetAt } from "../game/cutScene";
import { useFocusSpot } from "../game/mapFocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { scrollCutTo, useCutLanding, useCutThread, useCutWidth, WIDE_CUT } from "../game/useCut";
import { CutBand } from "./CutBand";
import { CutControls } from "./CutControls";
import { CutMenu } from "./CutMenu";
import { CutMomentCard } from "./CutMomentCard";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
import "./OceanCut.css";
import "./CutChrome.css";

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
 * L'onglet Carte en v3 (ADR 0141) : la coupe verticale de l'océan, qu'on fait défiler de bas en
 * haut, chaque être cerné de sa couleur (le monde, les autres joueurs, les alliés). La goutte est
 * la zone du joueur : quand l'océan s'ouvre, elle devient l'océan. Un appui long sur sa cellule
 * montre la carte en tableau.
 */
export function OceanCut(props: Props) {
  const { state, lang, hidden } = props;
  const frame = useRef<HTMLDivElement>(null);
  const width = useCutWidth(frame);
  const wide = width >= WIDE_CUT;
  const show = { prey: props.showPrey, world: props.showWorld, predators: props.showPredators };
  const thread = useCutThread(state.zone, show.world, hidden);
  const [open, setOpen] = useState<CutOpen | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const scene = cutScene(state, show, wide);
  const { bands, youY, moment } = { ...scene, moment: thread.moment };
  const from = moment?.type === "ascent" ? bands.find((band) => band.zone === moment.from) : null;
  const table = thread.memory.view === "table";
  useCutLanding(frame, hidden || table, youY, from ? from.top : null);
  // Un rapport demande une case : la fiche de l'organisme qui s'y trouve s'ouvre.
  const targets = scene.targets;
  useFocusSpot(
    useCallback(
      (spot) => {
        const found = targetAt(targets, spot);
        if (found !== null) setOpen({ type: "target", id: found.id });
      },
      [targets],
    ),
  );
  const openMenu = (trigger: HTMLElement): void => {
    thread.noteHeld();
    setMenu(trigger);
  };
  return (
    <section
      className="cut"
      data-testid="map"
      aria-label={translate(lang, "cut.label")}
      hidden={hidden}
    >
      {table ? (
        <CutTable state={state} lang={lang} show={show} onOpen={setOpen} onMenu={openMenu} />
      ) : (
        <>
          <div className="cut-scroll" ref={frame} data-testid="cut">
            <div className="cut-lame" style={{ height: `${String(cutHeight(bands))}px` }}>
              {bands.map((band) => (
                <CutBand
                  key={band.zone}
                  {...scene}
                  band={band}
                  state={state}
                  lang={lang}
                  world={show.world}
                  targets={band.mine ? scene.targets : []}
                  trips={band.mine ? scene.trips : []}
                  wide={wide}
                  width={width}
                  onOpen={setOpen}
                  onHome={props.onHome}
                  onMenu={openMenu}
                />
              ))}
            </div>
          </div>
          <CutControls
            state={state}
            lang={lang}
            world={show.world}
            bands={bands}
            tip={!thread.memory.held}
            onGo={(y) => {
              scrollCutTo(frame.current, y, true);
            }}
            onYou={() => {
              scrollCutTo(frame.current, youY, true);
            }}
            onOrder={props.onOrder}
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
