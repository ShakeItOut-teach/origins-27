import type { ResourceId, TextKey } from "@o27/data";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { MomentNote } from "./MomentNote";

interface Props {
  readonly loss: { readonly resource: ResourceId; readonly amount: number };
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Le bandeau qui dit ce que la cellule vient de perdre, et pourquoi. */
export function LossNote({ loss, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <MomentNote
      lang={lang}
      testId="loss"
      good={false}
      title={
        <>
          {t("loss.title")} · <ResourceIcon id={loss.resource} />
          <span className="loss-amount">{formatAmount(loss.amount, lang)}</span>
        </>
      }
      onClose={onClose}
    >
      <span>{t("loss.text")}</span>
    </MomentNote>
  );
}
