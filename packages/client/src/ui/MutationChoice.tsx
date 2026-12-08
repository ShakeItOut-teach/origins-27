import { BALANCE } from "@o27/data";
import type { MutationId, TextKey } from "@o27/data";
import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/** Le choix d'une mutation : trois proposées, une seule gardée. Sorti d'`App.tsx` (C-03). */
interface ChoiceProps {
  readonly options: readonly MutationId[];
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly lang: Lang;
  readonly onChoose: (mutation: MutationId) => void;
}

export function MutationChoice({ options, families, lang, onChoose }: ChoiceProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const [picked, setPicked] = useState<MutationId | null>(null);
  return (
    <div className="veil" role="dialog" aria-modal="true">
      <div className="note note-wide" data-testid="mutation-choice">
        <h2>{t("mutation.heading")}</h2>
        <div className="mutations">
          {options.map((id) => (
            <button
              key={id}
              type="button"
              className={`mutation${picked === id ? " is-picked" : ""}`}
              aria-pressed={picked === id}
              data-testid={`mutation-${id}`}
              onClick={() => {
                setPicked(id);
              }}
            >
              <strong>{t(`mutation.${id}.name`)}</strong>
              <span>{t(`mutation.${id}.effect`)}</span>
              {families && (
                <small className="mutation-family" data-testid={`mutation-family-${id}`}>
                  {t(`family.${BALANCE.mutations[id].family}.name`)}
                </small>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="button"
          disabled={picked === null}
          data-testid="mutation-confirm"
          data-enter=""
          onClick={() => {
            if (picked !== null) onChoose(picked);
          }}
        >
          {t("action.choose")}
        </button>
      </div>
    </div>
  );
}
