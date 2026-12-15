import type { TextKey } from "@o27/data";
import { formatOrdinal, translate } from "../game/text";
import type { Lang } from "../game/text";

/** La note d'arrivée : la lignée a pris pied sur la terre ferme, à cette place. */
export function ApexNote({
  lang,
  place,
  onClose,
}: {
  readonly lang: Lang;
  readonly place: number;
  readonly onClose: () => void;
}) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="loss is-good" role="status" data-testid="apex-note">
      <strong>{t("apex.done")}</strong>
      <span>{t("apex.place").replace("{n}", formatOrdinal(place, lang))}</span>
      <button type="button" className="close" aria-label={t("action.close")} onClick={onClose}>
        ×
      </button>
    </div>
  );
}
