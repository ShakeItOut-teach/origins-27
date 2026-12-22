import { speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import { useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { CoreRoom } from "../game/coreRoom";
import type { SlidePanel } from "../game/nucleusMenu";
import { SLIDE_SIZE, coreJoins, placeOn, queuedSpots, settleLayout } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { translate } from "../game/text";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { flagLook } from "../game/flagLook";
import { noteGesture } from "../game/gestures";
import type { SlideLook } from "../game/slideLook";
import { useSlideDrag } from "../game/useSlideDrag";
import { ARRANGE_OPENS_WITH, stainOf } from "../game/slideLook";
import { PigmentPicker } from "./PigmentPicker";
import { SlideLayer, SlideTools } from "./SlideParts";
import "./Slide.css";

/** La taille de la grille, lue par la feuille : la même partout où l'on pose et vise (slideLayout). */
const FIELD_SIZE = { "--slide-size": SLIDE_SIZE } as CSSProperties;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La lame est-elle sous les yeux ? Cachée, elle reste là : la cellule y garde sa place. */
  readonly shown: boolean;
  /** Un organite touché : il mène à sa page, ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** Les choix du joueur pour sa lame, gardés sur l'appareil. */
  readonly look: SlideLook;
  readonly onLook: (next: SlideLook) => void;
  /** Le réglage ouvert depuis le menu du noyau, dans une fiche par-dessus le bas de l'écran (ADR 0152, décision 16), ou `null`. */
  readonly panel: SlidePanel | null;
  readonly onPanel: (panel: SlidePanel | null) => void;
  /** L'organite visé par le prochain pas, calculé une fois par la Cellule (F-16), ou `null`. */
  readonly aimed: OrganelleId | null;
  /** Un organite vient d'être soulevé par un appui long. */
  readonly onLift: () => void;
  /** La phrase de l'appui long, tant qu'il n'a pas servi ; sinon rien. */
  readonly tip: string | null;
  /** La cellule, posée au milieu de la lame. */
  readonly children: ReactNode;
}

/** Un organite du tour de la lame : tous, sauf le Noyau, au cœur de la cellule. */
const onRing = (slot: SlotLook): slot is SlotLook & { readonly id: Movable } =>
  slot.id !== "nucleus";

/**
 * La lame de microscope (ADR 0134, 0151) : une eau sombre, la cellule dessinée par le jeu au milieu,
 * ses organites détourés autour ; dessus, le nom latin de l'espèce et la zone. Elle est là dès le premier
 * toucher ; les organites la rejoignent à leur palier. Un appui long
 * soulève un organite, qu'on glisse (il s'aimante à la grille, jamais par-dessus un autre) ; au
 * clavier, les flèches le déplacent (ADR 0150). Les couleurs et le fond se règlent dans une fiche par-dessus le bas de l'écran (ADR 0152, décision 16),
 * ouverts depuis le menu du noyau.
 */
export function Slide(props: Props) {
  const { state, lang, shown, look, panel, children } = props;
  const t = (key: TextKey): string => translate(lang, key);
  // Chaque choix de la lame est compté (règle C-17) : la couleur, le fond.
  const onLook = (next: SlideLook): void => {
    if (next.stain !== look.stain) noteGesture("slideStain");
    if (next.wash !== look.wash) noteGesture("slideWash");
    props.onLook(next);
  };
  const [picked, setPicked] = useState<Movable | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const slots = isVisible("buildSlots", state.tier) ? cellSlots(state).filter(onRing) : [];
  const layout = settleLayout(
    slots.map((slot) => slot.id),
    look.layout,
  );
  // Les cases dont la file attend, une fois : la pastille d'un chantier voisin ne s'y pose pas, et
  // celle du Noyau se pose sous la cellule, sauf si la file d'un organite de la dernière case d'une
  // colonne de côté ou d'un coin du bas l'en empêche (ADR 0152, décision 15).
  const queued = queuedSpots(slots, layout);
  const coreRoom = coreJoins(queued);
  const move = (id: Movable, spot: number): void => {
    // Reposé sur sa case : rien n'a bougé, rien à garder ni à compter.
    if (layout[id] === spot) return;
    noteGesture("slideMove");
    props.onLook({ ...look, layout: placeOn(layout, id, spot) });
  };
  const arrangeable = shown && isVisible(ARRANGE_OPENS_WITH, state.tier);
  // Un appui long soulève un organite (ADR 0150) ; il est compté (C-17).
  const { drag, bind, lifting } = useSlideDrag(field, arrangeable, move, () => {
    noteGesture("slideLift");
    props.onLift();
  });
  const open = arrangeable ? panel : null;
  const choosing = open === "colors";
  // Le réglage des couleurs fermé, l'organite choisi est lâché.
  if (!choosing && picked !== null) setPicked(null);
  const zone = translate(lang, zoneNameKey(state.zone));
  const here = flagLook({ here: shown });
  const away = flagLook({ away: !shown });
  // La lame prend la place qui reste sur la page de la Cellule, carrée (ADR 0149) ; ses réglages
  // s'ouvrent par-dessus le bas de l'écran, sans la pousser (ADR 0152, décision 16).
  return (
    <>
      <div
        className={`slide-room ${here.className}`.trim()}
        data-testid="slide-room"
        {...here.data}
      >
        <section
          className={`slide ${away.className}`.trim()}
          {...away.data}
          style={stainOf(look.stain)}
          aria-label={t("slide.label")}
          data-testid="slide"
        >
          <header className="slide-head">
            <p className="slide-tag">
              <span className="slide-species">{speciesOf(state).name}</span>
              <span className="slide-zone">{zone}</span>
            </p>
            {props.tip !== null && (
              <p className="slide-tip" data-testid="slide-tip">
                {props.tip}
              </p>
            )}
          </header>
          <div className="slide-field" ref={field} style={FIELD_SIZE}>
            <CoreRoom value={coreRoom}>{children}</CoreRoom>
            {slots.length > 0 && (
              <SlideLayer
                state={state}
                lang={lang}
                slots={slots}
                layout={layout}
                queued={queued}
                look={look}
                movable={arrangeable}
                choosing={choosing}
                picked={choosing ? picked : null}
                drag={drag}
                bind={bind}
                lifting={lifting}
                aimed={props.aimed}
                onPick={props.onPick}
                onChoose={setPicked}
                onMove={move}
              />
            )}
          </div>
        </section>
      </div>
      {open !== null && (
        <SlideTools
          lang={lang}
          look={look}
          panel={open}
          picked={choosing ? picked : null}
          onLook={onLook}
          onClose={() => {
            props.onPanel(null);
          }}
          field={field}
          returnFocus={() =>
            field.current?.querySelector<HTMLElement>(MARK_SELECTORS.slotNucleus) ?? null
          }
          Picker={PigmentPicker}
        />
      )}
    </>
  );
}
