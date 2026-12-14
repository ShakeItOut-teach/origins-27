import type { TextKey } from "@o27/data";
import type { DoneNote as Note } from "../game/doneNote";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly note: Note;
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Une recherche achevée, dite une fois dans les nouvelles du moment ; la croix la retire. */
export function DoneNote({ note, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="loss is-good" role="status" data-testid="evolution-note">
      <strong>{t("evolution.done")}</strong>
      <span>
        {t(`evolution.${note.evolution}.name`)} · {t("label.level")} {note.level}
      </span>
      <button type="button" className="close" aria-label={t("action.close")} onClick={onClose}>
        ×
      </button>
    </div>
  );
}
