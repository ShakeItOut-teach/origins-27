import type { PigmentId, TextKey } from "@o27/data";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { screenGesture } from "../game/arrival";
import { depthText, descentStops, sceneBar, slideEnded } from "../game/arrivalScreen";
import type { ArrivalScene, DescentSlide } from "../game/arrivalScreen";
import { useBrowserBar } from "../game/browserBar";
import type { Community } from "../game/community";
import { noteGesture } from "../game/gestures";
import { reducedMotion } from "../game/motion";
import { washColor } from "../game/pigment";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { GameStore } from "../game/store";
import { waterToken } from "../game/tokens";
import { ArrivalFilm } from "./ArrivalFilm";
import { Dialog } from "./Dialog";
import { InvitedBy } from "./LazyInvitedBy";
import { PigmentPicker } from "./PigmentPicker";
import "./Arrival.css";

interface Props {
  readonly lang: Lang;
  readonly store: Pick<GameStore, "getInvited">;
  readonly community: Pick<Community, "friends"> | null;
  /** Le pigment proposé d'office : le plus proche de la teinte que la cellule a déjà. */
  readonly suggested: PigmentId;
  /** « Naître » touché : la cellule naît de ce pigment, l'arrivée se lève. */
  readonly onBorn: (pigment: PigmentId) => void;
  /** L'horloge injectée (F-18), lue à l'arrivée et au départ de chaque écran (C-17). */
  readonly clock: () => number;
}

export function Arrival({ lang, store, community, suggested, onBorn, clock }: Props) {
  const [scene, setScene] = useState<ArrivalScene>("film");
  const [shownAt] = useState(clock);
  const [invited] = useState(store.getInvited);
  const since = useRef(shownAt);
  // Le geste d'un écran, selon le temps qu'il est resté affiché (C-17).
  const noteScreen = (step: "Apex" | "Born"): void => {
    noteGesture(screenGesture(step, since.current, clock()));
  };
  const sceneRef = useRef<HTMLDivElement>(null);
  // L'écran est dans l'eau de sa zone ; la barre du navigateur la prend, puis rend celle de l'en-tête.
  const water = sceneBar(scene);
  useBrowserBar(water);
  // Un écran remplace l'autre : le focus passe à son seul geste, jamais hors de la fenêtre (F-12).
  useEffect(() => {
    sceneRef.current?.querySelector<HTMLElement>("[data-arrival-go]")?.focus();
  }, [scene]);
  return (
    <Dialog veilClassName="arrival-veil" className="arrival" testId="arrival">
      {(titleId) => (
        <div
          ref={sceneRef}
          className={`arrival-scene is-${scene}`}
          style={water === null ? undefined : ({ "--cut-field": `var(${water})` } as CSSProperties)}
          data-scene={scene}
        >
          {scene === "film" && (
            <ArrivalFilm
              lang={lang}
              titleId={titleId}
              top={
                invited !== null &&
                community !== null && <InvitedBy {...{ lang, invited }} ask={community.friends} />
              }
              onDescend={() => {
                noteScreen("Apex");
                since.current = clock();
                setScene(reducedMotion() ? "birth" : "descent");
              }}
            />
          )}
          {scene === "descent" && (
            <Descent
              lang={lang}
              titleId={titleId}
              onEnd={(skipped) => {
                if (skipped) noteGesture("arriveSkip");
                since.current = clock();
                setScene("birth");
              }}
            />
          )}
          {scene === "birth" && (
            <Birth
              lang={lang}
              titleId={titleId}
              suggested={suggested}
              onBorn={(pigment) => {
                noteScreen("Born");
                onBorn(pigment);
              }}
            />
          )}
        </div>
      )}
    </Dialog>
  );
}

/**
 * La descente, par paliers (G-29) : l'eau change d'une zone à l'autre, la profondeur aussi, à la
 * fin de chaque glissement. Un toucher la passe. « Réduire les animations » n'y entre jamais.
 */
function Descent(props: { lang: Lang; titleId: string; onEnd: (skipped: boolean) => void }) {
  const { lang, onEnd } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const stops = useMemo(() => descentStops(), []);
  // L'eau glisse vers `at` ; le nom, la profondeur et la barre restent ceux du palier atteint,
  // qui couvre encore le haut de l'écran, jusqu'à la fin du glissement.
  const [slide, setSlide] = useState<DescentSlide>({ at: 0, landed: 0 });
  const stop = stops[slide.landed] ?? stops[0];
  useBrowserBar(stop === undefined ? null : waterToken(stop.zone));
  // Le premier glissement part après la première image, pour que la transition se joue.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setSlide((now) => ({ ...now, at: 1 }));
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <button
      type="button"
      className="arrival-descent"
      aria-label={t("arrival.skip")}
      data-testid="arrival-skip"
      data-arrival-go=""
      onClick={() => {
        onEnd(true);
      }}
    >
      <span
        className="arrival-waters"
        style={{ "--at": slide.at } as CSSProperties}
        onTransitionEnd={() => {
          const next = slideEnded(slide, stops.length);
          if (next !== null) setSlide(next);
          else onEnd(false);
        }}
      >
        {stops.map((entry) => (
          <span
            key={entry.zone}
            className="arrival-water"
            style={{ "--cut-field": `var(${waterToken(entry.zone)})` } as CSSProperties}
          />
        ))}
      </span>
      {stop !== undefined && (
        <span className="arrival-depth" key={stop.zone}>
          <span className="arrival-kicker" id={props.titleId}>
            {t(stop.name)}
          </span>
          <span className="arrival-meters">{depthText(lang, stop.depth)}</span>
        </span>
      )}
    </button>
  );
}

/** La naissance, tout en bas : la cellule, sa teinte, « Naître » (ADR 0075). */
function Birth(props: {
  lang: Lang;
  titleId: string;
  suggested: PigmentId;
  onBorn: (pigment: PigmentId) => void;
}) {
  const { lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const [picked, setPicked] = useState<PigmentId>(props.suggested);
  const bottom = useMemo(() => descentStops().at(-1), []);
  return (
    <>
      {bottom !== undefined && (
        <p className="arrival-kicker" id={props.titleId}>
          {t(bottom.name)}
          <span className="arrival-meters">{depthText(lang, bottom.depth)}</span>
        </p>
      )}
      <div className="arrival-cell" style={{ "--wash": washColor(picked) } as CSSProperties}>
        <img src="/figures/bacterie.webp" alt="" width="400" height="400" />
        <span className="arrival-wash" aria-hidden="true" />
      </div>
      <PigmentPicker lang={lang} picked={picked} onPick={setPicked} />
      <button
        type="button"
        className="button"
        data-testid="opening-start"
        data-arrival-go=""
        onClick={() => {
          props.onBorn(picked);
        }}
      >
        {t("opening.start")}
      </button>
    </>
  );
}
