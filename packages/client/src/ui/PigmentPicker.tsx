import { PIGMENT_IDS } from "@o27/data";
import type { PigmentId, TextKey } from "@o27/data";
import { useId } from "react";
import type { CSSProperties } from "react";
import { swatchColor, swatchEdge } from "../game/pigment";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./PigmentPicker.css";

interface Props {
  readonly lang: Lang;
  /** Le pigment marqué comme pris : celui de la cellule, ou celui proposé à la naissance. */
  readonly picked: PigmentId | null;
  readonly onPick: (pigment: PigmentId) => void;
  readonly labelledBy?: string;
}

export function PigmentPicker({ lang, picked, onPick, labelledBy }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const label = useId();
  return (
    <div className="pigments" role="group" aria-labelledby={labelledBy ?? label}>
      {labelledBy === undefined && (
        <p className="pigments-label" id={label}>
          {t("pigment.label")}
        </p>
      )}
      <ul className="pigments-row">
        {PIGMENT_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              className="pigments-dot"
              aria-label={t(`pigment.${id}`)}
              aria-pressed={picked === id}
              data-testid={`pigment-${id}`}
              style={{ "--swatch": swatchColor(id), "--edge": swatchEdge(id) } as CSSProperties}
              onClick={() => {
                onPick(id);
              }}
            />
          </li>
        ))}
      </ul>
      {labelledBy === undefined && (
        <p className="pigments-name" aria-hidden="true">
          {picked === null ? " " : t(`pigment.${picked}`)}
        </p>
      )}
    </div>
  );
}
