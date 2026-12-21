import type { SlotLook } from "../game/cellSlots";
import { fillText, formatTimer, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./SignatureRing.css";
import "./SlotMarks.css";

/** La file d'un organite : l'icône de la file et le nombre de chantiers qui attendent (G-60). */
export function QueueMark(props: {
  readonly lang: Lang;
  readonly queued: number;
  readonly className: string;
  readonly testId?: string;
}) {
  return (
    <span className={props.className} aria-hidden="true" data-testid={props.testId}>
      <LineIcon name="queue" size={20} />
      {fillText(translate(props.lang, "slide.queuedMark"), { n: props.queued })}
    </span>
  );
}

/**
 * Les pastilles d'un organite, les mêmes sur le Noyau et sur la lame (ADR 0151) : son niveau
 * (G-06), le minuteur de son chantier (G-07), l'icône de la file et leur nombre si d'autres
 * chantiers attendent (G-60), son nom s'il est visé par le prochain pas. Chaque vue les place, par
 * le préfixe de ses classes (`cell-core`, `slide`). En chantier, le Noyau porte le minuteur et
 * le niveau côte à côte ; sur la lame, une case est trop petite : le minuteur prend la place du
 * niveau, qui revient à la fin du chantier et reste dans la fiche (ADR 0152).
 */
export function SlotMarks(props: {
  readonly lang: Lang;
  readonly slot: SlotLook;
  readonly now: number;
  readonly timers: boolean;
  readonly aimed: boolean;
  readonly prefix: "cell-core" | "slide";
  readonly levelTestId?: string;
}) {
  const { lang, slot, prefix } = props;
  const level = slot.level > 0 && (
    // Un niveau qui change remonte l'étiquette : elle sursaute.
    <span
      key={slot.level}
      className={`slot-mark slot-mark-level ${prefix}-level`}
      aria-hidden="true"
      data-testid={props.levelTestId}
    >
      {slot.level}
    </span>
  );
  const timer = slot.endsAt !== null && props.timers && (
    <span className={`slot-mark ${prefix}-timer`} aria-hidden="true" data-testid="slot-timer">
      {formatTimer(slot.endsAt - props.now, lang)}
    </span>
  );
  return (
    <>
      {timer === false ? (
        level
      ) : prefix === "cell-core" ? (
        // Sur le Noyau, le minuteur puis le niveau, côte à côte : aucun ne couvre l'autre (G-06, G-07).
        <span className="cell-core-build" data-testid="slot-build">
          {timer}
          {level}
        </span>
      ) : (
        // Sur la lame, le minuteur à la place du niveau (propriétaire, 21/12/2026, « B », ADR 0152).
        timer
      )}
      {slot.queued > 0 && (
        <QueueMark
          lang={lang}
          queued={slot.queued}
          className={`slot-mark slot-mark-queued ${prefix}-queued`}
          testId={`slot-queue-${slot.id}`}
        />
      )}
      {props.aimed && (
        <span className={`slot-mark slot-mark-aim ${prefix}-aim`} aria-hidden="true">
          {translate(lang, `organelle.${slot.id}.name`)}
        </span>
      )}
    </>
  );
}
