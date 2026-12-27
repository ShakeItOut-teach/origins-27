import { BALANCE } from "@o27/data";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import {
  FILM_FILES,
  FILM_HEIGHT,
  FILM_WIDTH,
  filmFit,
  filmNews,
  filmPlay,
  filmStepAt,
  filmTitleAt,
} from "../game/arrivalFilm";
import { emphasisParts } from "../game/emphasis";
import { FILM_START, FILM_STILL, runFilm, stillPicture } from "../game/filmPlayer";
import type { FilmControl, FilmShown } from "../game/filmPlayer";
import { filmFits, filmStage } from "../game/filmStage";
import { noteGesture } from "../game/gestures";
import { startsAtKeyboard, watchKeyboard } from "../game/keyboardInUse";
import { holdMusic } from "../game/musicHold";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FilmPitch } from "./FilmPitch";
import { GlyphButton } from "./GlyphButton";
import { LineIcon } from "./LineIcon";
import "./ArrivalFilm.css";

interface Props {
  readonly lang: Lang;
  readonly titleId: string;
  readonly top?: ReactNode;
  readonly onDescend: () => void;
}

function useFilm() {
  const video = useRef<HTMLVideoElement>(null);
  const control = useRef<FilmControl | null>(null);
  const [shown, setShown] = useState<FilmShown>(() => (filmFits() ? FILM_START : FILM_STILL));
  useEffect(() => {
    if (video.current === null) {
      noteGesture("arriveFilmStill");
      return undefined;
    }
    const film = runFilm(video.current, filmStage(setShown));
    control.current = film;
    return film.stop;
  }, []);
  useEffect(() => (shown.still ? undefined : holdMusic()), [shown.still]);
  return { video, control, shown };
}

export function ArrivalFilm({ lang, titleId, top, onDescend }: Props) {
  const { video, control, shown } = useFilm();
  const [tried] = useState(() => !shown.still);
  const [keys, setKeys] = useState(startsAtKeyboard);
  useEffect(() => watchKeyboard(window, setKeys), []);
  const page = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const go = useRef<HTMLButtonElement>(null);
  const still = shown.still || shown.asks;
  const goIsWhite = shown.still || shown.seen;
  const playIsWhite = shown.asks && !shown.seen;
  useEffect(() => {
    if (playIsWhite) play.current?.focus();
    else if (still && page.current?.contains(document.activeElement) !== true) go.current?.focus();
  }, [shown, still, playIsWhite]);
  return (
    <div
      ref={page}
      className={`film${still ? (top ? " is-invited is-still" : " is-still") : ""}${keys ? " has-keys" : ""}`}
      style={{ "--film-shape": FILM_WIDTH / FILM_HEIGHT } as CSSProperties}
      data-testid="arrival-film"
    >
      {!shown.still && <FilmScreen lang={lang} video={video} shown={shown} />}
      {still && <FilmPicture first={stillPicture(tried, Reflect.get(navigator, "connection"))} />}
      {top}
      {shown.asks && (
        <div className="film-ask">
          <GlyphButton
            ref={play}
            name={filmPlay(lang)}
            className={playIsWhite ? "glyph-round film-play is-white" : "glyph-round film-play"}
            testId="arrival-play"
            onClick={() => {
              control.current?.start();
              go.current?.focus();
            }}
          >
            <LineIcon name="play" filled />
          </GlyphButton>
        </div>
      )}
      <div className="film-words">
        <FilmPitch lang={lang} titleId={titleId} still={still} />
        {!still && <FilmStep lang={lang} shown={shown} />}
        <p className="voice-only" role="status">
          {filmNews(lang, shown)}
        </p>
        <FilmStake lang={lang} failed={shown.failed} />
        <button
          ref={go}
          type="button"
          className={goIsWhite ? "button film-go" : "button button-quiet film-go"}
          data-testid="arrival-descend"
          data-arrival-go=""
          onClick={onDescend}
        >
          {translate(lang, "arrival.descend")}
        </button>
      </div>
      {!still && (
        <GlyphButton
          name={translate(lang, "sound.toggle")}
          className="glyph-round film-sound"
          testId="arrival-sound"
          pressed={shown.sound}
          onClick={() => {
            control.current?.toggleSound();
          }}
        >
          <LineIcon name={shown.sound ? "sound" : "mute"} />
        </GlyphButton>
      )}
    </div>
  );
}

function FilmPicture({ first }: { readonly first: string }) {
  const [picture, setPicture] = useState(first);
  return (
    <div className="film-screen">
      <img
        className={picture === FILM_FILES.wait ? "film-picture is-wait" : "film-picture"}
        src={picture}
        alt=""
        width={FILM_WIDTH}
        height={FILM_HEIGHT}
        onError={() => {
          setPicture(FILM_FILES.wait);
        }}
      />
    </div>
  );
}

function fitLines(title: HTMLElement): void {
  for (const line of title.querySelectorAll("span")) {
    line.style.removeProperty("--film-fit");
    const text = document.createRange();
    text.selectNodeContents(line);
    const fit = filmFit(text.getBoundingClientRect().width, title.clientWidth);
    line.style.setProperty("--film-fit", String(fit));
  }
}

function FilmScreen(props: {
  readonly lang: Lang;
  readonly video: RefObject<HTMLVideoElement | null>;
  readonly shown: FilmShown;
}) {
  const { lang, shown } = props;
  const lines = useMemo(() => filmTitleAt(lang, shown.moment), [lang, shown.moment]);
  const lit = shown.lit && lines.length > 0;
  const title = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (title.current !== null) fitLines(title.current);
  }, [lines]);
  return (
    <div className={shown.asks ? "film-screen is-away" : "film-screen"} aria-hidden="true">
      <video
        ref={props.video}
        className="film-picture"
        poster={FILM_FILES.wait}
        width={FILM_WIDTH}
        height={FILM_HEIGHT}
        preload="auto"
        tabIndex={-1}
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
      />
      <p ref={title} className={lit ? "film-title is-lit" : "film-title"} data-testid="film-title">
        {lines.map((line) => (
          <span key={line.text} style={{ "--film-size": line.size / FILM_WIDTH } as CSSProperties}>
            {line.text}
          </span>
        ))}
      </p>
    </div>
  );
}

function FilmStake({ lang, failed }: { readonly lang: Lang; readonly failed: boolean }) {
  const stake = fillText(translate(lang, "arrival.pitchStrongest"), {
    n: formatCount(BALANCE.world.organisms, lang),
  });
  return (
    <p className="film-stake" aria-hidden={failed || undefined} data-testid="arrival-pitch">
      {failed
        ? filmNews(lang, { waits: false, failed })
        : emphasisParts(stake).map((part, index) =>
            part.strong ? <strong key={index}>{part.text}</strong> : part.text,
          )}
    </p>
  );
}

function FilmStep({ lang, shown }: { readonly lang: Lang; readonly shown: FilmShown }) {
  const step = useMemo(() => filmStepAt(lang, shown.moment), [lang, shown.moment]);
  const isLit = shown.waits || (shown.lit && step !== null);
  return (
    <p
      className={isLit ? "film-step is-lit" : "film-step"}
      aria-hidden="true"
      data-testid="film-step"
    >
      <span className="film-rank">{step?.rank}</span>
      <span className="film-step-text">{shown.waits ? filmNews(lang, shown) : step?.text}</span>
    </p>
  );
}
