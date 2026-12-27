import { filmGoal, filmPromises, filmSteps } from "../game/arrivalFilm";
import type { Lang } from "../game/text";
import "./FilmPitch.css";

export function FilmPitch(props: {
  readonly lang: Lang;
  readonly titleId: string;
  readonly still: boolean;
}) {
  const { lang, still } = props;
  return (
    <div className={still ? "film-pitch" : "voice-only"} data-testid="film-pitch">
      <ol className="film-steps">
        {filmSteps(lang).map((step, index) => (
          <li key={step.text}>
            <span className="film-rank" aria-hidden="true">
              {index + 1}
            </span>
            {step.text}
          </li>
        ))}
      </ol>
      {filmPromises(lang).map((promise) => (
        <p key={promise} className="voice-only">
          {promise}
        </p>
      ))}
      <h1 className="film-goal" id={props.titleId}>
        {filmGoal(lang).map((line) => (
          <span key={line}>{`${line} `}</span>
        ))}
      </h1>
    </div>
  );
}
