import type { TextKey } from "@o27/data";
import type { DoneNote as Note } from "../game/doneNote";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { MomentNote } from "./MomentNote";

interface Props {
  readonly note: Note;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/**
 * Une recherche achevée, dite une fois dans les nouvelles du moment : une évolution exprimée, ou
 * un rang de cellules filles acquis au Réticulum (lot 3). La croix la retire.
 */
export function DoneNote({ note, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const rank = note.kind === "rank";
  return (
    <MomentNote
      lang={lang}
      testId={rank ? "rank-note" : "evolution-note"}
      good
      title={
        note.kind === "rank" ? fillText(t("ranks.done"), { n: note.rank }) : t("evolution.done")
      }
      onClose={onClose}
    >
      <span>
        {note.kind === "rank" ? (
          t("ranks.doneText")
        ) : (
          <>
            {t(`evolution.${note.evolution}.name`)} · {t("label.level")} {note.level}
          </>
        )}
      </span>
    </MomentNote>
  );
}
