import type { TextKey } from "@o27/data";
import { formatOrdinal, translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { MomentNote } from "./MomentNote";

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
    <MomentNote lang={lang} testId="apex-note" good title={t("apex.done")} onClose={onClose}>
      <span>{fillText(t("apex.place"), { n: formatOrdinal(place, lang) })}</span>
    </MomentNote>
  );
}
