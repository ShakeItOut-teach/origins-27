import type { TextKey } from "@o27/data";
import { useState } from "react";
import type { Movable } from "../game/slideLayout";
import { STAINS, stainOf, withWash } from "../game/slideLook";
import type { SlideLook } from "../game/slideLook";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { PigmentPicker } from "./PigmentPicker";
import "./SlideTools.css";

interface Props {
  readonly lang: Lang;
  readonly look: SlideLook;
  /** L'organite choisi, ou `null`. */
  readonly picked: Movable | null;
  readonly onLook: (next: SlideLook) => void;
  readonly onReset: () => void;
  /**
   * Le nuancier, passé par la lame : chargés à la demande, les outils n'importent rien de ce que le
   * premier écran porte déjà (règle F-15), sinon il se couperait en morceaux plus lourds.
   */
  readonly Picker: typeof PigmentPicker;
}

/**
 * Les outils du mode Arranger (ADR 0134), sous la lame : une phrase qui dit quoi faire, puis le
 * lavis de l'organite choisi (les six pigments, ou celui d'origine), le fond de la lame (une
 * coloration), et « Remettre en ordre ». Le choix se voit tout de suite sur la lame.
 */
export function SlideTools({ lang, look, picked, onLook, onReset, Picker }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [panel, setPanel] = useState<"color" | "stain" | null>(null);
  const name = picked === null ? "" : t(`organelle.${picked}.name`);
  const open = panel === "color" && picked === null ? null : panel;
  const toggle = (next: "color" | "stain"): void => {
    setPanel(open === next ? null : next);
  };
  return (
    <div className="slide-tools" data-testid="slide-tools">
      <p className="slide-hint" role="status">
        {picked === null ? t("slide.hint") : t("slide.picked").replace("{o}", name)}
      </p>
      <div className="slide-tool-row">
        {picked !== null && (
          <button
            type="button"
            className="button button-quiet button-small"
            aria-expanded={open === "color"}
            data-testid="slide-color"
            onClick={() => {
              toggle("color");
            }}
          >
            {t("slide.color")}
          </button>
        )}
        <button
          type="button"
          className="button button-quiet button-small"
          aria-expanded={open === "stain"}
          data-testid="slide-stain"
          onClick={() => {
            toggle("stain");
          }}
        >
          {t("slide.stain")}
        </button>
        <button
          type="button"
          className="button button-quiet button-small"
          data-testid="slide-reset"
          onClick={onReset}
        >
          {t("slide.reset")}
        </button>
      </div>
      {open === "color" && picked !== null && (
        <div className="slide-panel">
          <Picker
            lang={lang}
            title={t("slide.colorOf").replace("{o}", name)}
            picked={look.wash[picked] ?? null}
            onPick={(pigment) => {
              onLook(withWash(look, picked, pigment));
            }}
          />
          <button
            type="button"
            className="link-button"
            aria-pressed={look.wash[picked] === undefined}
            data-testid="slide-color-original"
            onClick={() => {
              onLook(withWash(look, picked, null));
            }}
          >
            {t("slide.colorOriginal")}
          </button>
        </div>
      )}
      {open === "stain" && (
        <div className="slide-panel" role="group" aria-label={t("slide.stainTitle")}>
          {STAINS.map((stain) => (
            <button
              key={stain}
              type="button"
              className="button button-quiet button-small slide-stain-pick"
              aria-pressed={look.stain === stain}
              data-testid={`slide-stain-${stain}`}
              onClick={() => {
                onLook({ ...look, stain });
              }}
            >
              <span className="slide-swatch" style={stainOf(stain)} aria-hidden="true" />
              {t(`slide.stain.${stain}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
