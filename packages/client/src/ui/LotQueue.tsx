import type { ReactNode } from "react";
import type { BirthLine } from "../game/centrosome";
import { centrosomeText } from "../game/centrosomeText";
import { refocus } from "../game/refocus";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { LineIcon } from "./LineIcon";
import { TroopIcon } from "./icons";
import "./BirthQueue.css";

interface LotProps {
  readonly line: BirthLine;
  readonly lang: Lang;
  readonly whole?: boolean;
}

function lotVoice({ from, troop, count, holes }: BirthLine, lang: Lang): string {
  const said = {
    ...holes,
    n: formatCount(count, lang),
    troop: centrosomeText(lang, `troop.${troop}.name`),
  };
  if (from === undefined) return fillText(centrosomeText(lang, "centro.born.voice"), said);
  return fillText(centrosomeText(lang, "splice.lot.voice"), {
    ...said,
    from: centrosomeText(lang, `troop.${from}.name`),
  });
}

function Lot({ line, lang, whole = false }: LotProps) {
  const n = formatShortCount(line.count, lang);
  return (
    <span className="birth-lot" role="img" aria-label={lotVoice(line, lang)}>
      {whole && line.from !== undefined && (
        <>
          <TroopIcon id={line.from} size={24} />
          <LineIcon name="then" size={20} />
        </>
      )}
      <TroopIcon id={line.troop} size={24} />
      {fillText(centrosomeText(lang, "centro.born.lot"), { n })}
    </span>
  );
}

export function LotQueue(props: {
  readonly lang: Lang;
  readonly lines: readonly BirthLine[];
  readonly lastFirst: boolean;
  readonly timed: boolean;
  readonly open: boolean;
  readonly testId: string;
  readonly onOpen: (open: boolean) => void;
  readonly children: ReactNode;
}) {
  const { lang, lines, lastFirst, timed, open, onOpen } = props;
  useBackKey(() => {
    onOpen(false);
    refocus('[data-testid="births-line"]', { preventScroll: true });
  }, Number(open));
  const last = lines.at(-1);
  const [first, ...others] =
    lastFirst && last !== undefined ? [last, ...lines.slice(0, -1)] : lines;
  return (
    <div className="births" data-testid={last === undefined ? undefined : props.testId}>
      {first !== undefined && last !== undefined && (
        <button
          type="button"
          className="births-line"
          aria-expanded={open}
          aria-controls={open ? "births-list" : undefined}
          data-testid="births-line"
          onClick={() => {
            onOpen(!open);
          }}
        >
          <span className="births-lots">
            <Lot line={first} lang={lang} />
            {others.length > 0 && (
              <span className="births-others">
                <span className="births-rest">
                  {others.map((line, index) => (
                    <Lot key={index} {...{ line, lang }} />
                  ))}
                  <span className="births-more" aria-hidden="true">
                    {centrosomeText(lang, "centro.born.more")}
                  </span>
                </span>
              </span>
            )}
            {timed && (
              <span className="births-left">
                <LineIcon name="time" size={20} />
                {last.holes.d}
              </span>
            )}
          </span>
          <LineIcon name="unfold" size={20} className="births-mark" />
        </button>
      )}
      {props.children}
    </div>
  );
}

export function LotList(props: {
  readonly lang: Lang;
  readonly lines: readonly BirthLine[];
  readonly label: string;
}) {
  const { lang, lines, label } = props;
  return (
    <ol
      className="birth-list"
      id="births-list"
      tabIndex={-1}
      aria-label={label}
      data-testid="births-list"
    >
      {lines.map((line, index) => (
        <li
          key={index}
          aria-current={line.running ? "true" : undefined}
          data-testid={`birth-${String(index)}`}
        >
          <Lot {...{ line, lang }} whole />
          <span className="birth-left" aria-hidden="true">
            {fillText(centrosomeText(lang, "centro.born.left"), line.holes)}
          </span>
        </li>
      ))}
    </ol>
  );
}
