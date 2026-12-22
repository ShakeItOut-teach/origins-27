import type { SlotLook } from "../game/cellSlots";
import { buildLeft } from "../game/cellFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./SignatureRing.css";
import "./SlotMarks.css";

/**
 * La file d'un organite : l'icône de la file et le nombre de chantiers qui attendent, sans autre
 * signe (G-60), comme le niveau porte son seul chiffre (G-06).
 */
export function QueueMark(props: {
  readonly queued: number;
  readonly className: string;
  readonly testId?: string;
}) {
  return (
    <span className={props.className} aria-hidden="true" data-testid={props.testId}>
      <LineIcon name="queue" size={20} />
      {props.queued}
    </span>
  );
}

/**
 * Les pastilles d'un organite, les mêmes sur le Noyau et sur la lame (ADR 0151) : son niveau
 * (G-06), le minuteur de son chantier (G-07), l'icône de la file et leur nombre si d'autres
 * chantiers attendent (G-60), son nom s'il est visé par le prochain pas. Chaque vue les place, par
 * le préfixe de ses classes (`cell-core`, `slide`). En chantier, le Noyau garde son niveau au
 * milieu du médaillon, et sa pastille se pose sous la cellule ; sur la lame, une case est trop
 * petite : le minuteur prend la place du niveau, qui revient à la fin du chantier et reste dans la
 * fiche (ADR 0152). En chantier avec une file, le minuteur et la file ne font qu'une pastille,
 * « 12 min · », l'icône, le nombre (propriétaire, 21/12/2026, « Oui », ADR 0152, décision 15),
 * sauf là où la file d'un voisin occupe l'eau où elle se poserait (`joined` faux,
 * ui/SlideLayer.tsx, game/coreRoom.ts) : les deux pastilles d'avant.
 */
export function SlotMarks(props: {
  readonly lang: Lang;
  readonly slot: SlotLook;
  readonly now: number;
  readonly timers: boolean;
  readonly aimed: boolean;
  readonly prefix: "cell-core" | "slide";
  readonly levelTestId?: string;
  /** Le minuteur et la file peuvent-ils se réunir ici (ui/SlideLayer.tsx, game/coreRoom.ts) ? */
  readonly joined?: boolean;
}) {
  const { lang, slot, prefix } = props;
  const left = buildLeft(lang, slot, props.now, props.timers);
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
  const together = left !== null && slot.queued > 0 && props.joined !== false;
  const timer =
    left === null ? (
      false
    ) : together ? (
      <span className={`slot-mark slot-mark-joined ${prefix}-joined`} aria-hidden="true">
        <span data-testid="slot-timer">{left}</span>
        <span className="slot-mark-dot">·</span>
        <QueueMark
          queued={slot.queued}
          className="slot-mark-in-queue"
          testId={`slot-queue-${slot.id}`}
        />
      </span>
    ) : (
      <span className={`slot-mark ${prefix}-timer`} aria-hidden="true" data-testid="slot-timer">
        {left}
      </span>
    );
  return (
    <>
      {/* Sur la lame, le minuteur à la place du niveau (propriétaire, 21/12/2026, « B », ADR 0152) ;
          le Noyau garde son niveau au milieu du médaillon, sa pastille va sous la cellule. */}
      {(prefix === "cell-core" || timer === false) && level}
      {timer}
      {slot.queued > 0 && !together && (
        <QueueMark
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
