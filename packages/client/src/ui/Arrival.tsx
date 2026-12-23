import { BALANCE } from "@o27/data";
import type { PigmentId, TextKey } from "@o27/data";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { screenGesture } from "../game/arrival";
import {
  GOAL_WORDS,
  depthText,
  descentStops,
  goalFacts,
  sceneBar,
  slideEnded,
} from "../game/arrivalScreen";
import type { ArrivalScene, DescentSlide } from "../game/arrivalScreen";
import { ARRIVAL_APEX } from "../game/apexFigure";
import { emphasisParts } from "../game/emphasis";
import { useBrowserBar } from "../game/browserBar";
import { factIcons, legendOf } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { reducedMotion } from "../game/motion";
import { washColor } from "../game/pigment";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { waterToken } from "../game/tokens";
import { useLegend } from "../game/useLegend";
import { Dialog } from "./Dialog";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { PigmentPicker } from "./PigmentPicker";
import "./Arrival.css";

const PITCH = [
  "arrival.pitchStrongest",
  "arrival.pitchAbyss",
  "arrival.pitchTalent",
] as const satisfies readonly TextKey[];

interface Props {
  readonly lang: Lang;
  /** Le pigment proposé d'office : le plus proche de la teinte que la cellule a déjà. */
  readonly suggested: PigmentId;
  /** « Naître » touché : la cellule naît de ce pigment, l'arrivée se lève. */
  readonly onBorn: (pigment: PigmentId) => void;
  /** L'horloge injectée (F-18), lue à l'arrivée et au départ de chaque écran (C-17). */
  readonly clock: () => number;
}

/**
 * L'arrivée (lot 5 de la refonte v3, ADR 0147) : la première chose que voit une partie neuve.
 * D'abord l'objectif, tout en haut, devant un APEX sur la terre ferme ; puis la descente, zone
 * après zone, jusqu'à la cellule, tout en bas ; enfin la naissance, la teinte et « Naître ». Un
 * écran, une idée ; un geste suffit à chacun. Elle remplace la page de titre (ADR 0075).
 */
export function Arrival({ lang, suggested, onBorn, clock }: Props) {
  const [scene, setScene] = useState<ArrivalScene>("apex");
  const [shownAt] = useState(clock);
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
          {scene === "apex" && (
            <Goal
              lang={lang}
              titleId={titleId}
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

/** L'objectif, tout en haut : l'APEX, sortir de l'eau, en icônes et en chiffres (G-60). */
function Goal(props: { lang: Lang; titleId: string; onDescend: () => void }) {
  const { lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendArrival");
  const facts = useMemo(() => goalFacts(lang), [lang]);
  const places = formatCount(BALANCE.world.organisms, lang);
  // La légende ne se calcule qu'ouverte (F-16).
  const entries = legend.open ? legendOf(lang, factIcons(facts), t, GOAL_WORDS) : [];
  return (
    <>
      <p className="arrival-kicker">{t("cut.goal")}</p>
      <img
        className="arrival-apex"
        src={ARRIVAL_APEX.src}
        srcSet={ARRIVAL_APEX.srcSet}
        sizes={ARRIVAL_APEX.sizes}
        alt={t("arrival.apexAlt")}
        width="320"
        height="200"
      />
      <h1 className="arrival-title" id={props.titleId}>
        {t("cut.goalTitle")}
      </h1>
      <p className="arrival-facts" data-testid="arrival-facts">
        {facts.map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
        <LegendButton legend={legend} label={t("legend.open")} />
      </p>
      <IconLegend legend={legend} label={t("legend.title")} entries={entries} />
      <div className="arrival-pitch" data-testid="arrival-pitch">
        {PITCH.map((key) => (
          <p key={key} className="arrival-pitch-line">
            {emphasisParts(fillText(t(key), { n: places })).map((part, index) =>
              part.strong ? <strong key={index}>{part.text}</strong> : part.text,
            )}
          </p>
        ))}
      </div>
      <button
        type="button"
        className="button"
        data-testid="arrival-descend"
        data-arrival-go=""
        onClick={props.onDescend}
      >
        {t("arrival.descend")}
      </button>
    </>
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
