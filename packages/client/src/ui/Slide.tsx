import { speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { ringSlots } from "../game/cellSlots";
import type { SlidePanel } from "../game/nucleusMenu";
import type { Movable } from "../game/slidePlace";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { flagLook } from "../game/flagLook";
import { noteGesture } from "../game/gestures";
import type { SlideLook } from "../game/slideLook";
import { ARRANGE_OPENS_WITH, stainOf } from "../game/slideLook";
import { PigmentPicker } from "./PigmentPicker";
import { SlideLayer, SlideTools } from "./SlideParts";
import "./Slide.css";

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
  readonly waiting?: Partial<Record<Rubric, Waiting>> | undefined;
  /** Un organite vient d'être soulevé par un appui long. */
  readonly onLift: () => void;
  /** La phrase de l'appui long, tant qu'il n'a pas servi ; sinon rien. */
  readonly tip: string | null;
  /** La cellule, posée au milieu de la lame. */
  readonly children: ReactNode;
}

export function Slide(props: Props) {
  const { state, lang, shown, look, panel, children } = props;
  const t = (key: TextKey): string => translate(lang, key);
  // Chaque choix de la lame est compté (règle C-17) : la couleur, le fond.
  const onLook = (next: SlideLook): void => {
    if (next.stain !== look.stain) noteGesture("slideStain");
    if (next.wash !== look.wash) noteGesture("slideWash");
    props.onLook(next);
  };
  const [held, setHeld] = useState(false);
  const [picked, setPicked] = useState<Movable | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const slots = ringSlots(state);
  const arrangeable = shown && isVisible(ARRANGE_OPENS_WITH, state.tier);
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
            <div role="status">
              {held && (
                <>
                  <p className="slide-tip" aria-hidden="true" data-testid="slide-tip">
                    {t("slide.place")}
                  </p>
                  <span className="voice-only">{t("slide.held")}</span>
                </>
              )}
            </div>
            {!held && props.tip !== null && (
              <p className="slide-tip" data-testid="slide-tip">
                {props.tip}
              </p>
            )}
          </header>
          <div className="slide-field" ref={field}>
            {children}
            {slots.length > 0 && (
              <SlideLayer
                state={state}
                lang={lang}
                shown={shown}
                slots={slots}
                look={look}
                onLook={props.onLook}
                movable={arrangeable}
                choosing={choosing}
                picked={choosing ? picked : null}
                aimed={props.aimed}
                waiting={props.waiting}
                onPick={props.onPick}
                onChoose={setPicked}
                onLift={props.onLift}
                onHold={setHeld}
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
