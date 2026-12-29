import type { PassageTextKey } from "@o27/data";
import { pillButton, plainButton } from "../game/buttonKind";
import type { EraseView, PassageMove } from "../game/passageDesk";
import type { PassageGame } from "../game/passageReceive";
import type { PassageKeep } from "../game/passageRecord";
import { otherSide, passageText } from "../game/passageText";
import type { PassageSide, PassageWords } from "../game/passageText";
import { localeOf, translate } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";
import "../theme/buttons.css";

const sideOf = ({ side }: PassageWords, which: PassageKeep): PassageSide =>
  which === "here" ? side : otherSide(side);

const nameOf = (words: PassageWords, { name }: PassageGame): string =>
  name ?? passageText(words, "passage.choice.nameless");

function factsOf(words: PassageWords, { level, since }: PassageGame): string {
  const long = { day: "numeric", month: "long" } as const;
  const date = new Intl.DateTimeFormat(localeOf(words.lang), long).format(since);
  if (level === null) return passageText(words, "passage.choice.since", { date });
  const nucleus = translate(words.lang, "organelle.nucleus.name");
  return passageText(words, "passage.choice.facts", { nucleus, level, date });
}

const ORDER = ["coming", "here"] as const satisfies readonly PassageKeep[];

type Games = Readonly<Record<PassageKeep, PassageGame>>;

export function PassageChoice(props: {
  readonly words: PassageWords;
  readonly games: Games;
  readonly waits: PassageMove | null;
  readonly onKeep: (keep: PassageKeep) => void;
  readonly onLater: () => void;
}) {
  const { words, games, waits, onKeep, onLater } = props;
  const busy = waits !== null;
  const t = (key: PassageTextKey, holes = {}): string => passageText(words, key, holes);
  const the = (which: PassageKeep) => t(`passage.${sideOf(words, which)}.the`);
  const of = (which: PassageKeep) => t(`passage.${sideOf(words, which)}.of`);
  return (
    <PassageFrame
      {...{ words, waits }}
      title={t("passage.choice.title")}
      testId="passage-choice"
      onClose={null}
      onBack={onLater}
    >
      <p className="passage-text">{t("passage.choice.text")}</p>
      <dl className="passage-games">
        {ORDER.map((which) => (
          <div key={which} className="passage-game">
            <dt className="passage-label">{t("passage.choice.place", { there: the(which) })}</dt>
            <dd>
              <strong>{nameOf(words, games[which])}</strong>
              <span className="passage-soft">{factsOf(words, games[which])}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="passage-acts">
        {ORDER.map((which) => (
          <button
            key={which}
            type="button"
            {...pillButton("quiet")}
            disabled={busy}
            data-testid={`passage-keep-${which}`}
            onClick={() => {
              onKeep(which);
            }}
          >
            {t("passage.choice.keep", { of: of(which) })}
          </button>
        ))}
        <button
          type="button"
          {...plainButton("link")}
          disabled={busy}
          data-testid="passage-later"
          onClick={onLater}
        >
          {t(`passage.choice.later${waits === "close" ? ".wait" : ""}`)}
        </button>
      </div>
    </PassageFrame>
  );
}

export function PassageErase(props: {
  readonly words: PassageWords;
  readonly view: EraseView;
  readonly waits: PassageMove | null;
  readonly onBack: () => void;
  readonly onErase: () => void;
}) {
  const { words, view, waits, onBack, onErase } = props;
  const busy = waits !== null;
  const lost = view.keep === "here" ? "coming" : "here";
  const of = passageText(words, `passage.${sideOf(words, lost)}.of`);
  const facts = factsOf(words, view[lost]);
  return (
    <PassageFrame
      {...{ words, waits }}
      title={passageText(words, "passage.erase.title", { name: nameOf(words, view[lost]) })}
      testId="passage-erase"
      onClose={null}
      onBack={onBack}
    >
      <p className="passage-said is-wrong">
        <LineIcon name="warning" size={20} />
        <span>{passageText(words, "passage.erase.text", { of, facts })}</span>
      </p>
      <p className="passage-text">
        {passageText(words, "passage.erase.other", { name: nameOf(words, view[view.keep]) })}
      </p>
      <div className="passage-acts">
        <button
          type="button"
          {...pillButton("main")}
          disabled={busy}
          data-testid="passage-erase-no"
          onClick={onBack}
        >
          {passageText(words, "passage.erase.no")}
        </button>
        <button
          type="button"
          {...pillButton("danger")}
          disabled={busy}
          data-testid="passage-erase-yes"
          onClick={onErase}
        >
          {passageText(words, `passage.erase.yes${waits === "erase" ? ".wait" : ""}`)}
        </button>
      </div>
    </PassageFrame>
  );
}
