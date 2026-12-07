import type { ResourceId, TextKey } from "@o27/data";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly loss: { readonly resource: ResourceId; readonly amount: number };
  readonly lang: Lang;
  readonly onClose: () => void;
}

/** Le bandeau qui dit ce que la cellule vient de perdre, et pourquoi. */
export function LossNote({ loss, lang, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className="loss" role="status" data-testid="loss">
      <strong>
        {t("loss.title")} · <ResourceIcon id={loss.resource} />
        {formatAmount(loss.amount, lang)}
      </strong>
      <span>{t("loss.text")}</span>
      <button type="button" className="close" aria-label={t("action.close")} onClick={onClose}>
        ×
      </button>
    </div>
  );
}
