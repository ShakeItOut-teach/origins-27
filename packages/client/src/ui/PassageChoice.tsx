import type { PassageTextKey } from "@o27/data";
import { pillButton } from "../game/buttonKind";
import { passageText } from "../game/passageText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PassageFrame } from "./PassageFrame";

export interface PassageGame {
  readonly name: string;
  readonly level: number;
  readonly date: string;
}

function GameLine(props: {
  readonly lang: Lang;
  readonly where: PassageTextKey;
  readonly game: PassageGame;
}) {
  const { lang, where, game } = props;
  const { level, date } = game;
  const nucleus = translate(lang, "organelle.nucleus.name");
  return (
    <div className="passage-game">
      <dt className="passage-label">{passageText(lang, where)}</dt>
      <dd>
        <strong>{game.name}</strong>
        <span className="passage-soft">
          {passageText(lang, "passage.choice.facts", { nucleus, level, date })}
        </span>
      </dd>
    </div>
  );
}

export function PassageChoice(props: {
  readonly lang: Lang;
  readonly browser: PassageGame;
  readonly app: PassageGame;
  readonly onTake: () => void;
  readonly onKeep: () => void;
}) {
  const { lang, browser, app, onTake, onKeep } = props;
  return (
    <PassageFrame
      {...{ lang }}
      title={passageText(lang, "passage.choice.title")}
      testId="passage-choice"
      onClose={null}
    >
      <p className="passage-text">{passageText(lang, "passage.choice.text")}</p>
      <dl className="passage-games">
        <GameLine lang={lang} where="passage.choice.browser" game={browser} />
        <GameLine lang={lang} where="passage.choice.app" game={app} />
      </dl>
      <div className="passage-acts">
        <button type="button" {...pillButton("main")} onClick={onTake}>
          {passageText(lang, "passage.choice.take")}
        </button>
        <button type="button" {...pillButton("quiet")} onClick={onKeep}>
          {passageText(lang, "passage.choice.keep")}
        </button>
      </div>
    </PassageFrame>
  );
}
